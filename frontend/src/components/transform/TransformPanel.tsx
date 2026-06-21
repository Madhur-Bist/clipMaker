import { Analysis } from '../../types';
import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface TransformPanelProps {
  analysis: Analysis;
}

export function TransformPanel({ analysis }: TransformPanelProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  return (
    <div className="space-y-4">
      {analysis.summary && (
        <div className="glass p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-400">AI Summary</h3>
            <button
              onClick={() => {
                navigator.clipboard.writeText(analysis.summary || '');
                setCopiedSummary(true);
                setTimeout(() => setCopiedSummary(false), 2000);
              }}
              className="text-xs text-cyan-400 hover:underline"
            >
              {copiedSummary ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-sm">{analysis.summary}</p>
        </div>
      )}

      {analysis.rewrittenScript && (
        <div className="glass p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-400">Rewritten Script</h3>
            <button
              onClick={() => {
                navigator.clipboard.writeText(analysis.rewrittenScript || '');
                setCopiedScript(true);
                setTimeout(() => setCopiedScript(false), 2000);
              }}
              className="text-xs text-cyan-400 hover:underline"
            >
              {copiedScript ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-sm text-gray-300">{analysis.rewrittenScript}</p>
        </div>
      )}

      <div className="glass p-4">
        <h3 className="text-sm font-medium text-gray-400 mb-2">Platform Descriptions</h3>
        {analysis.descriptions?.youtube && (
          <div className="mb-3">
            <p className="text-xs font-medium text-red-400 mb-1">YouTube</p>
            <p className="text-sm text-gray-300">{analysis.descriptions.youtube}</p>
          </div>
        )}
        {analysis.descriptions?.tiktok && (
          <div className="mb-3">
            <p className="text-xs font-medium text-cyan-400 mb-1">TikTok</p>
            <p className="text-sm text-gray-300">{analysis.descriptions.tiktok}</p>
          </div>
        )}
        {analysis.descriptions?.instagram && (
          <div>
            <p className="text-xs font-medium text-pink-400 mb-1">Instagram</p>
            <p className="text-sm text-gray-300">{analysis.descriptions.instagram}</p>
          </div>
        )}
      </div>
    </div>
  );
}
