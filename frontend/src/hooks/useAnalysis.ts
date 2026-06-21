import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Analysis, Copyright } from '../types';

export function useAnalysis(projectId: string | undefined) {
  return useQuery<Analysis>({
    queryKey: ['analysis', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then(r => r.data.analysis),
    enabled: !!projectId,
  });
}

export function useCopyright(projectId: string | undefined) {
  return useQuery<Copyright>({
    queryKey: ['copyright', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then(r => r.data.copyright),
    enabled: !!projectId,
  });
}
