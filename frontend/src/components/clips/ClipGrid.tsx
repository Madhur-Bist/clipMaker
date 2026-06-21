import { Clip } from '../../types';
import { ClipCard } from './ClipCard';
import { Button } from '../ui/button';
import { Download } from 'lucide-react';

interface ClipGridProps {
  clips: Clip[];
  projectId?: string;
  onDownloadClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
}

export function ClipGrid({ clips, projectId, onDownloadClip, onDeleteClip }: ClipGridProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Generated Clips ({clips.length})</h3>
        {projectId && clips.length > 0 && (
          <Button size="sm" variant="secondary">
            <Download className="w-4 h-4 mr-2" />
            <a href={`/api/download/project/${projectId}`}>Download All</a>
          </Button>
        )}
      </div>
      {clips.length === 0 ? (
        <div className="glass p-8 text-center text-gray-500">
          <p>No clips generated yet. They'll appear here once processing is complete.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {clips.map((clip) => (
            <ClipCard key={clip._id} clip={clip} onDownload={onDownloadClip} onDelete={onDeleteClip} />
          ))}
        </div>
      )}
    </div>
  );
}
