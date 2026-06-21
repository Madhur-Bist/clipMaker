import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { Clip } from '../types';

export function useClips(projectId: string | undefined) {
  return useQuery<Clip[]>({
    queryKey: ['clips', projectId],
    queryFn: () => api.get(`/clips?projectId=${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });
}

export function useDeleteClip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/clips/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clips'] }),
  });
}

export function useDownloadClip() {
  return useMutation({
    mutationFn: (id: string) =>
      api.get(`/download/clip/${id}`, { responseType: 'blob' }).then(r => {
        const url = window.URL.createObjectURL(new Blob([r.data]));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'clip.mp4';
        a.click();
        window.URL.revokeObjectURL(url);
      }),
  });
}
