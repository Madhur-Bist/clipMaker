import { Transcript } from '../models/Transcript';
import { callAI } from './client';

const ANALYSIS_SYSTEM_PROMPT = `You are a viral content analyst. Analyze transcripts and detect the highest-engagement moments.
Return JSON with structure: { "moments": [{ "start": number, "end": number, "score": 0-100, "type": string, "reason": string }] }
Types: curiosity, emotional, storytelling, shocking, contrarian, business, motivational, educational, funny, retention
Score is engagement potential. Focus on hooks, peaks, and retention triggers.`;

export async function analyzeTranscript(videoId: string): Promise<{
  moments: any[];
  summary: string;
}> {
  const transcript = await Transcript.findOne({ videoId });
  if (!transcript) throw new Error(`NOT_FOUND: Transcript for video ${videoId} not found`);

  const text = transcript.fullText.slice(0, 15000);
  const result = await callAI(
    `Analyze this transcript and find the most engaging moments for short-form viral clips:\n\n${text}`,
    ANALYSIS_SYSTEM_PROMPT,
    'json'
  );

  const parsed = JSON.parse(result);

  const summaryResult = await callAI(
    `Summarize this transcript in 2-3 sentences:\n\n${text}`,
    'You are a content summarizer. Be concise and informative.',
    'text'
  );

  return {
    moments: (parsed.moments || []).filter((m: any) => m.start !== undefined && m.end !== undefined),
    summary: summaryResult,
  };
}
