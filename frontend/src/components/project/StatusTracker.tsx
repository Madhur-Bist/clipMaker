import { Job } from '../../types';
import { CheckCircle2, Loader2, XCircle, Circle } from 'lucide-react';

const JOB_ORDER = ['download', 'transcribe', 'analyze', 'clip', 'caption', 'voiceover', 'export'];

interface StatusTrackerProps {
  jobs: Job[];
}

export function StatusTracker({ jobs }: StatusTrackerProps) {
  const getJobStatus = (type: string) => {
    const job = jobs.find(j => j.type === type);
    if (!job) return 'pending';
    return job.status;
  };

  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Processing Pipeline</h3>
      <div className="space-y-2">
        {JOB_ORDER.map((step) => {
          const status = getJobStatus(step);
          const Icon = status === 'completed' ? CheckCircle2 : status === 'active' ? Loader2 : status === 'failed' ? XCircle : Circle;
          const color = status === 'completed' ? 'text-green-400' : status === 'active' ? 'text-cyan-400 animate-spin' : status === 'failed' ? 'text-red-400' : 'text-gray-600';

          return (
            <div key={step} className="flex items-center gap-3">
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="text-sm capitalize">{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
