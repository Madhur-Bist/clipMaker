import { callAI } from './client';

const VOICEOVER_SYSTEM_PROMPT = `Create a voiceover script and scene suggestions for a short-form video.
The script should be timed and matched to visual scenes.

Return JSON with structure:
{
  "narrationScript": "full voiceover script text",
  "sections": [{ "startTime": number, "endTime": number, "text": string, "sceneSuggestion": string }],
  "estimatedDuration": number (seconds)
}`;

export async function generateVoiceover(transcript: string): Promise<{
  narrationScript: string;
  sections: { startTime: number; endTime: number; text: string; sceneSuggestion: string }[];
  estimatedDuration: number;
}> {
  const result = await callAI(
    `Create a voiceover script from this content:\n\n${transcript.slice(0, 4000)}`,
    VOICEOVER_SYSTEM_PROMPT,
    'json'
  );
  return JSON.parse(result);
}
