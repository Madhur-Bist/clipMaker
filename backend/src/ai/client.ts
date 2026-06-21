import OpenAI from 'openai';
import { env } from '../config/env';

let openaiInstance: OpenAI | null = null;

export function getAIClient(): OpenAI {
  if (!openaiInstance) {
    const apiKey = env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY not configured');
    }
    openaiInstance = new OpenAI({ apiKey });
  }
  return openaiInstance;
}

export async function callAI(prompt: string, systemPrompt: string = 'You are a helpful assistant.', format: 'json' | 'text' = 'text'): Promise<string> {
  const client = getAIClient();
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ],
    response_format: format === 'json' ? { type: 'json_object' } : undefined,
    temperature: 0.7,
    max_tokens: 2000,
  });
  return response.choices[0]?.message?.content || '';
}
