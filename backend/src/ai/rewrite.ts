import { callAI } from './client';

const REWRITE_SYSTEM_PROMPT = `Rewrite this content for a short-form vertical video. Requirements:
- Preserve the original meaning
- Use completely different wording
- Simplify language for broad appeal
- Increase engagement and hook retention
- Maximum 120 words
- Suitable for voiceover narration
- Sound natural when spoken aloud`;

export async function rewriteScript(transcript: string): Promise<string> {
  const result = await callAI(
    `Rewrite this for a 60-second vertical video:\n\n${transcript.slice(0, 4000)}`,
    REWRITE_SYSTEM_PROMPT,
    'text'
  );
  return result.trim();
}
