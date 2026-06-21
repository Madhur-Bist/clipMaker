import { callAI } from './client';
import { PlatformDescriptions } from '../types';

const DESC_SYSTEM_PROMPT = `Generate platform-optimized descriptions for YouTube, TikTok, and Instagram.
Each should be tailored to the platform's style and best practices.

Return JSON with structure: { "youtube": string, "tiktok": string, "instagram": string }`;

export async function generateDescriptions(transcript: string, summary: string): Promise<PlatformDescriptions> {
  const result = await callAI(
    `Content summary: ${summary}\n\nTranscript: ${transcript.slice(0, 2000)}\n\nGenerate platform descriptions.`,
    DESC_SYSTEM_PROMPT,
    'json'
  );
  const parsed = JSON.parse(result);
  return {
    youtube: parsed.youtube || '',
    tiktok: parsed.tiktok || '',
    instagram: parsed.instagram || '',
  };
}
