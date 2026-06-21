import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Transcript } from '../types';

export function useTranscript(videoId: string | undefined) {
  return useQuery<Transcript>({
    queryKey: ['transcript', videoId],
    queryFn: () => api.get(`/transcripts/${videoId}`).then(r => r.data),
    enabled: !!videoId,
  });
}
