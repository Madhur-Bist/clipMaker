import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env';

export function extractAudio(videoPath: string, outputName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(env.OUTPUT_DIR, `${outputName}.wav`);
    ffmpeg(videoPath)
      .output(outputPath)
      .audioCodec('pcm_s16le')
      .audioFrequency(16000)
      .audioChannels(1)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function createClip(inputPath: string, start: number, duration: number, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .setStartTime(start)
      .duration(duration)
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function reframeToVertical(inputPath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .size('1080x1920')
      .aspect('9:16')
      .autopad(true)
      .videoFilter('crop=ih*9/16:ih')
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function addCaptions(inputPath: string, subtitlePath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilter(`subtitles=${subtitlePath}:force_style='Fontsize=24,Alignment=2'`)
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function getVideoMetadata(inputPath: string): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) return reject(err);
      const stream = metadata.streams.find(s => s.codec_type === 'video');
      resolve({
        duration: metadata.format.duration || 0,
        width: stream?.width || 0,
        height: stream?.height || 0,
      });
    });
  });
}

export function concatClips(clipPaths: string[], outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const listPath = path.join(env.OUTPUT_DIR, 'concat_list.txt');
    fs.writeFileSync(listPath, clipPaths.map(p => `file '${p}'`).join('\n'));
    ffmpeg(listPath)
      .inputOptions(['-f', 'concat', '-safe', '0'])
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => {
        fs.unlinkSync(listPath);
        resolve(outputPath);
      })
      .on('error', (err) => {
        fs.unlinkSync(listPath);
        reject(err);
      })
      .run();
  });
}
