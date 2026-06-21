import { Project } from '../../types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';
import { formatDuration } from '../../lib/utils';

interface ProjectHeaderProps {
  project: Project;
  onDelete: () => void;
}

export function ProjectHeader({ project, onDelete }: ProjectHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold">{project.metadata?.title || project.name}</h1>
        <div className="flex items-center gap-3 mt-1 text-sm text-gray-400">
          <Badge variant={project.status === 'ready' ? 'success' : project.status === 'error' ? 'error' : 'warning'}>
            {project.status}
          </Badge>
          {project.metadata?.duration && (
            <span>{formatDuration(project.metadata.duration)}</span>
          )}
          {project.metadata?.channel && (
            <span>{project.metadata.channel}</span>
          )}
          <span className="capitalize">{project.sourceType}</span>
        </div>
      </div>
      <Button variant="destructive" size="sm" onClick={onDelete}>
        <Trash2 className="w-4 h-4 mr-2" />
        Delete
      </Button>
    </div>
  );
}
