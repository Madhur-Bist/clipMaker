import { Progress } from '../ui/progress';

interface StorageGaugeProps {
  used: number;
  limit?: number;
}

export function StorageGauge({ used, limit = 500 * 1024 * 1024 }: StorageGaugeProps) {
  const percentage = Math.min((used / limit) * 100, 100);

  return (
    <div className="glass p-6">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Storage Usage</h3>
      <Progress value={percentage} className="h-3" />
      <p className="text-xs text-gray-500 mt-2">
        {percentage.toFixed(1)}% used
      </p>
    </div>
  );
}
