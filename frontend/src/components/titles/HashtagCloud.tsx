import { HashtagSuggestion } from '../../types';
import { useState } from 'react';

interface HashtagCloudProps {
  hashtags: HashtagSuggestion[];
}

export function HashtagCloud({ hashtags }: HashtagCloudProps) {
  const [copied, setCopied] = useState(false);

  const copyAll = () => {
    const text = hashtags.map(h => `#${h.tag}`).join(' ');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="glass p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-400">AI Hashtags</h3>
        <button onClick={copyAll} className="text-xs text-cyan-400 hover:underline">
          {copied ? 'Copied!' : 'Copy all'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {hashtags.map((h, i) => (
          <span
            key={i}
            className="text-sm px-2 py-1 rounded-full bg-white/5 text-gray-300 hover:bg-white/10 cursor-pointer transition-colors"
            onClick={() => {
              navigator.clipboard.writeText(`#${h.tag}`);
            }}
          >
            #{h.tag}
          </span>
        ))}
      </div>
    </div>
  );
}
