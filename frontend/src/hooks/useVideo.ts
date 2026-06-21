import { useMutation } from '@tanstack/react-query';
import api from '../lib/api';

export function useProcessUrl() {
  return useMutation({
    mutationFn: (data: { url: string; name?: string }) =>
      api.post('/videos/process', data).then(r => r.data),
  });
}

export function useUploadVideo() {
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post('/videos/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then(r => r.data);
    },
  });
}
