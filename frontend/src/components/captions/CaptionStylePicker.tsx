import { useState } from 'react';
import { Badge } from '../ui/badge';

interface CaptionStylePickerProps {
  current?: string;
  onChange?: (style: string) => void;
}

const STYLES = [
  { id: 'tiktok', label: 'TikTok', desc: 'Bold, centered, word-by-word' },
  { id: 'instagram', label: 'Instagram', desc: 'Clean, bottom-aligned' },
  { id: 'shorts', label: 'Shorts', desc: 'Highlighted keywords, animated' },
];

export function CaptionStylePicker({ current, onChange }: CaptionStylePickerProps) {
  const [selected, setSelected] = useState(current || 'tiktok');

  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Caption Style</h3>
      <div className="flex gap-2">
        {STYLES.map((style) => (
          <button
            key={style.id}
            onClick={() => {
              setSelected(style.id);
              onChange?.(style.id);
            }}
            className={`flex-1 p-3 rounded-lg text-left transition-all ${
              selected === style.id ? 'bg-white/10 border border-cyan-500' : 'bg-white/5 border border-transparent'
            }`}
          >
            <Badge variant={selected === style.id ? 'default' : 'outline'}>{style.label}</Badge>
            <p className="text-xs text-gray-500 mt-1">{style.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
