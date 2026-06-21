import { Film, Video, Scissors, HardDrive } from 'lucide-react';
import { formatFileSize } from '../../lib/utils';

interface StatsCardsProps {
  totalProjects: number;
  totalVideos: number;
  totalClips: number;
  storageUsed: number;
}

export function StatsCards({ totalProjects, totalVideos, totalClips, storageUsed }: StatsCardsProps) {
  const stats = [
    { icon: Film, label: 'Projects', value: totalProjects },
    { icon: Video, label: 'Videos', value: totalVideos },
    { icon: Scissors, label: 'Clips', value: totalClips },
    { icon: HardDrive, label: 'Storage', value: formatFileSize(storageUsed) },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {stats.map((stat) => (
        <div key={stat.label} className="glass p-6 glass-hover">
          <div className="flex items-center gap-3">
            <stat.icon className="w-8 h-8 text-cyan-400" />
            <div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-gray-400">{stat.label}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
