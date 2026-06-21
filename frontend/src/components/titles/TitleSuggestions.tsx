import { TitleSuggestion } from '../../types';
import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface TitleSuggestionsProps {
  titles: TitleSuggestion[];
}

export function TitleSuggestions({ titles }: TitleSuggestionsProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copy = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">AI Titles</h3>
      <div className="space-y-2">
        {titles.map((t, i) => (
          <div
            key={i}
            className="flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
            onClick={() => copy(t.text, i)}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 w-5">{i + 1}.</span>
              <span className="text-sm">{t.text}</span>
            </div>
            {copiedIndex === i ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4 text-gray-500" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
