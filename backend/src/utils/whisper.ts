import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import { env } from '../config/env';

const execAsync = promisify(exec);

interface WordTimestamp {
  start: number;
  end: number;
  word: string;
  confidence: number;
}

interface Segment {
  start: number;
  end: number;
  text: string;
  speaker?: string;
  confidence: number;
}

interface TranscriptionResult {
  fullText: string;
  segments: Segment[];
  words: WordTimestamp[];
  language: string;
}

export async function transcribeAudio(audioPath: string, outputName: string): Promise<TranscriptionResult> {
  const outputDir = env.OUTPUT_DIR;
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const outputPath = path.join(outputDir, `${outputName}.json`);
  const scriptPath = path.join(__dirname, 'transcribe.py');

  if (!fs.existsSync(scriptPath)) {
    return { fullText: '', segments: [], words: [], language: 'en' };
  }

  try {
    await execAsync(
      `python "${scriptPath}" "${audioPath}" "${outputPath}"`,
      { maxBuffer: 100 * 1024 * 1024, timeout: 600000 }
    );
  } catch (error: any) {
    console.error('Transcription error:', error.message);
    return { fullText: '', segments: [], words: [], language: 'en' };
  }

  if (!fs.existsSync(outputPath)) {
    return { fullText: '', segments: [], words: [], language: 'en' };
  }

  const data = JSON.parse(fs.readFileSync(outputPath, 'utf-8'));
  const allWords: WordTimestamp[] = [];
  const segments: Segment[] = (data.segments || []).map((s: any) => {
    const segWords: WordTimestamp[] = (s.words || []).map((w: any) => ({
      start: w.start,
      end: w.end,
      word: w.word,
      confidence: w.confidence || 0,
    }));
    allWords.push(...segWords);
    return {
      start: s.start,
      end: s.end,
      text: s.text,
      speaker: s.speaker,
      confidence: s.confidence || 0,
    };
  });

  const fullText = segments.map(s => s.text).join(' ');

  return {
    fullText,
    segments,
    words: allWords,
    language: data.language || 'en',
  };
}
