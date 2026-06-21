import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { useProcessUrl } from '../../hooks/useVideo';
import { useNavigate } from 'react-router-dom';

export function UrlInput() {
  const [url, setUrl] = useState('');
  const processUrl = useProcessUrl();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    try {
      const result = await processUrl.mutateAsync({ url: url.trim() });
      navigate(`/project/${result.projectId}`);
    } catch (err) {
      console.error('Failed to process URL', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 max-w-2xl mx-auto">
      <Input
        placeholder="Paste YouTube, Vimeo, Twitch, TikTok, Loom, or MP4 URL..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="flex-1 h-12 text-base"
      />
      <Button type="submit" size="lg" disabled={processUrl.isPending}>
        {processUrl.isPending ? 'Processing...' : 'Generate Clips'}
      </Button>
    </form>
  );
}
