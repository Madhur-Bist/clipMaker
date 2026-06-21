import { useNavigate } from 'react-router-dom';
import { Project } from '../../types';
import { Badge } from '../ui/badge';
import { formatDate, formatDuration, getStatusColor } from '../../lib/utils';

interface RecentProjectsProps {
  projects: Project[];
}

export function RecentProjects({ projects }: RecentProjectsProps) {
  const navigate = useNavigate();

  return (
    <div className="glass p-6">
      <h2 className="text-lg font-semibold mb-4">Recent Projects</h2>
      <div className="space-y-3">
        {projects.length === 0 && (
          <p className="text-gray-500 text-center py-8">No projects yet. Create your first one!</p>
        )}
        {projects.slice(0, 10).map((project) => (
          <div
            key={project._id}
            className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
            onClick={() => navigate(`/project/${project._id}`)}
          >
            <div>
              <p className="font-medium">{project.name}</p>
              <p className="text-sm text-gray-500">
                {project.metadata?.duration ? formatDuration(project.metadata.duration) : 'N/A'} |
                {formatDate(project.createdAt)} |
                {project.sourceType}
              </p>
            </div>
            <Badge variant={project.status === 'ready' ? 'success' : project.status === 'error' ? 'error' : 'warning'}>
              <span className={getStatusColor(project.status)}>
                {project.status}
              </span>
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
