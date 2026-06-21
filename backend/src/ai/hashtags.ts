import { callAI } from './client';

const HASHTAG_PROMPT = `Generate 20 hashtags for short-form video content, ranked by relevance from highest to lowest.
Include a mix of: broad trending tags, niche content tags, and platform-specific tags.

Return JSON with structure: { "hashtags": [{ "tag": string, "relevance": 1-100 }] }`;

export async function generateHashtags(transcript: string, summary: string): Promise<{ tag: string; relevance: number }[]> {
  const result = await callAI(
    `Content summary: ${summary}\n\nTranscript excerpt: ${transcript.slice(0, 2000)}\n\nGenerate 20 ranked hashtags.`,
    HASHTAG_PROMPT,
    'json'
  );
  const parsed = JSON.parse(result);
  return (parsed.hashtags || []).slice(0, 20);
}
