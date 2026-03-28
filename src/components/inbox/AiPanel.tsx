'use client';

import { useState } from 'react';
import { useAiSuggest } from '../../hooks/useAiSuggest';

interface Props {
  workspaceId: string;
  threadId: string;
  onUseSuggestion: (text: string) => void;
}

type Tone = 'formal' | 'casual' | 'sales';

export function AiPanel({ workspaceId, threadId, onUseSuggestion }: Props) {
  const [tone, setTone] = useState<Tone>('formal');
  const [mode, setMode] = useState<'reply' | 'summary'>('reply');
  const { suggestion, loading, error, suggestReply, summarise, clear } = useAiSuggest(workspaceId);

  async function handleGenerate() {
    if (mode === 'reply') await suggestReply(threadId, tone);
    else await summarise(threadId);
  }

  return (
    <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-brand-50 to-white border-b border-gray-100">
        <span className="text-brand-600 text-lg leading-none">✦</span>
        <span className="text-sm font-semibold text-brand-700">T4N AI</span>
      </div>

      {/* Controls */}
      <div className="px-4 py-3 space-y-3">
        {/* Mode toggle */}
        <div className="flex rounded-lg bg-gray-100 p-0.5 text-xs">
          {(['reply', 'summary'] as const).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); clear(); }}
              className={`flex-1 py-1.5 rounded-md font-medium transition-colors capitalize ${
                mode === m ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {m === 'reply' ? 'Suggest reply' : 'Summarise'}
            </button>
          ))}
        </div>

        {/* Tone picker — only for reply mode */}
        {mode === 'reply' && (
          <div className="flex gap-1.5">
            {(['formal', 'casual', 'sales'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTone(t)}
                className={`flex-1 text-xs py-1 rounded-md border font-medium transition-colors capitalize ${
                  tone === t
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-xs font-medium py-2 rounded-lg transition-colors"
        >
          {loading ? 'Generating…' : mode === 'reply' ? 'Generate reply' : 'Summarise thread'}
        </button>
      </div>

      {/* Result */}
      {error && (
        <div className="mx-4 mb-3 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>
      )}

      {suggestion && (
        <div className="mx-4 mb-4 space-y-2">
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap max-h-48 overflow-y-auto custom-scroll">
            {suggestion}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { onUseSuggestion(suggestion); clear(); }}
              className="flex-1 text-xs bg-brand-600 hover:bg-brand-700 text-white font-medium py-1.5 rounded-lg transition-colors"
            >
              Use this
            </button>
            <button
              onClick={clear}
              className="text-xs text-gray-500 hover:text-gray-700 px-2"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
