import { Clip } from '../../types';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Download, Trash2 } from 'lucide-react';
import { formatDuration } from '../../lib/utils';

interface ClipCardProps {
  clip: Clip;
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ClipCard({ clip, onDownload, onDelete }: ClipCardProps) {
  return (
    <div className="glass overflow-hidden">
      <div className="aspect-[9/16] bg-gray-900 flex items-center justify-center">
        <video src={`/api/download/clip/${clip._id}`} className="w-full h-full object-cover" controls />
      </div>
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <Badge variant="default">{clip.type}</Badge>
          <span className="text-sm text-gray-400">{formatDuration(clip.duration)}</span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => onDownload(clip._id)}>
            <Download className="w-3 h-3 mr-1" /> Download
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onDelete(clip._id)}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
