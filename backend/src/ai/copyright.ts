import { callAI } from './client';
import { Copyright } from '../models/Copyright';

const COPYRIGHT_SYSTEM_PROMPT = `Analyze this content for copyright risk. Classify the source type and assess risk.

Return JSON with structure:
{
  "sourceClassification": "original" | "podcast" | "interview" | "news" | "tv" | "movie" | "sports" | "anime" | "music" | "course" | "documentary",
  "riskScore": "low" | "medium" | "high",
  "riskReason": "string explaining why this risk level was assigned",
  "explanation": "detailed analysis of the content's nature"
}`;

const TRANSFORMATION_SYSTEM_PROMPT = `Analyze how transformative the clip creation process would be for this content. 
Calculate scores 0-100 for each dimension.

Return JSON with structure:
{
  "transformationScore": 0-100,
  "originalityScore": 0-100,
  "scores": {
    "reframing": 0-100,
    "captionChanges": 0-100,
    "narrationAdded": 0-100,
    "summaryAdded": 0-100,
    "visualChanges": 0-100,
    "voiceoverAdded": 0-100
  },
  "originalityLabel": "low" | "medium" | "high"
}`;

export async function analyzeCopyright(projectId: string, videoId: string, transcript: string): Promise<void> {
  const [riskResult, transformResult] = await Promise.all([
    callAI(transcript.slice(0, 3000), COPYRIGHT_SYSTEM_PROMPT, 'json'),
    callAI(transcript.slice(0, 3000), TRANSFORMATION_SYSTEM_PROMPT, 'json'),
  ]);

  const risk = JSON.parse(riskResult);
  const transform = JSON.parse(transformResult);

  await Copyright.create({
    projectId,
    videoId,
    sourceClassification: risk.sourceClassification || 'unknown',
    riskScore: risk.riskScore || 'medium',
    riskReason: risk.riskReason || 'Unable to determine risk level',
    transformationScore: transform.transformationScore || 0,
    originalityScore: transform.originalityScore || 0,
    analysisDetails: {
      riskExplanation: risk.explanation || '',
      transformationScores: transform.scores || {},
      originalityLabel: transform.originalityLabel || 'medium',
    },
  });
}
