import { Transcript } from '../../types';

interface TranscriptViewerProps {
  transcript: Transcript;
}

export function TranscriptViewer({ transcript }: TranscriptViewerProps) {
  return (
    <div className="glass p-4 max-h-96 overflow-y-auto">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Transcript</h3>
      <div className="space-y-3">
        {transcript.segments.map((seg, i) => (
          <div key={i} className="flex gap-3">
            <span className="text-xs text-gray-500 whitespace-nowrap mt-0.5">
              {formatTime(seg.start)}
            </span>
            <div>
              {seg.speaker && (
                <span className="text-xs text-cyan-400 font-medium">{seg.speaker}</span>
              )}
              <p className="text-sm">{seg.text}</p>
            </div>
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
