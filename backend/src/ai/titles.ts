import { callAI } from './client';
import { Moment } from '../types';

const TITLE_PROMPT = `Generate 10 viral-worthy titles for this content. Each title must be:
- Under 80 characters
- Intriguing / clickable
- Suitable for YouTube Shorts / TikTok / Instagram Reels

Return JSON with structure: { "titles": [{ "text": string, "score": 0-100 }] }`;

export async function generateTitles(transcript: string, moments: Moment[]): Promise<{ text: string; score: number }[]> {
  const momentText = moments.map(m => `[${m.start}s-${m.end}s] (${m.type}, score:${m.score}) ${m.reason}`).join('\n');
  const result = await callAI(
    `Transcript excerpt: ${transcript.slice(0, 3000)}\n\nKey moments:\n${momentText}\n\nGenerate 10 viral titles.`,
    TITLE_PROMPT,
    'json'
  );
  const parsed = JSON.parse(result);
  return (parsed.titles || []).slice(0, 10);
}
