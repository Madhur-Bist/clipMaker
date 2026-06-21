import { useProjects } from '../hooks/useProjects';
import { StatsCards } from '../components/dashboard/StatsCards';
import { RecentProjects } from '../components/dashboard/RecentProjects';
import { StorageGauge } from '../components/dashboard/StorageGauge';

export default function Dashboard() {
  const { data: projects, isLoading } = useProjects();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/5 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-white/5 rounded-2xl" />)}
          </div>
          <div className="h-64 bg-white/5 rounded-2xl" />
        </div>
      </div>
    );
  }

  const totalVideos = projects?.length || 0;
  const totalClips = 0;
  const totalStorage = projects?.reduce((sum, p) => sum + (p.storageUsed || 0), 0) || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>
      <StatsCards
        totalProjects={projects?.length || 0}
        totalVideos={totalVideos}
        totalClips={totalClips}
        storageUsed={totalStorage}
      />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentProjects projects={projects || []} />
        </div>
        <div>
          <StorageGauge used={totalStorage} />
        </div>
      </div>
    </div>
  );
}
