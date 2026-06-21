import { Moment } from '../../types';

interface MomentsTimelineProps {
  moments: Moment[];
}

const TYPE_COLORS: Record<string, string> = {
  curiosity: 'border-cyan-500',
  emotional: 'border-pink-500',
  storytelling: 'border-purple-500',
  shocking: 'border-red-500',
  contrarian: 'border-orange-500',
  business: 'border-blue-500',
  motivational: 'border-green-500',
  educational: 'border-yellow-500',
  funny: 'border-amber-500',
  retention: 'border-indigo-500',
};

export function MomentsTimeline({ moments }: MomentsTimelineProps) {
  const sorted = [...moments].sort((a, b) => a.start - b.start);

  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Detected Moments</h3>
      <div className="space-y-2">
        {sorted.map((m, i) => (
          <div
            key={i}
            className={`border-l-2 pl-3 py-2 ${TYPE_COLORS[m.type] || 'border-gray-600'}`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs text-gray-500">
                {formatTime(m.start)} - {formatTime(m.end)}
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-white/10 capitalize">{m.type}</span>
              <span className="text-xs font-bold" style={{ color: m.score > 80 ? '#22c55e' : m.score > 60 ? '#eab308' : '#ef4444' }}>
                {m.score}%
              </span>
            </div>
            <p className="text-sm text-gray-300">{m.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
