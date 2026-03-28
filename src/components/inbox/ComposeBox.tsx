'use client';

import { useCompose } from '../../hooks/useCompose';

interface Props {
  workspaceId: string;
  threadId: string;
  onSent: () => void;
  onAiSuggest?: (text: string) => void;
}

export function ComposeBox({ workspaceId, threadId, onSent, onAiSuggest }: Props) {
  const { body, setBody, send, sending, error } = useCompose(workspaceId, threadId, onSent);

  function handleKeyDown(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') send();
  }

  return (
    <div className="border-t border-gray-200 bg-white p-4">
      {error && (
        <p className="text-red-600 text-xs mb-2">{error}</p>
      )}
      <div className="border border-gray-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-transparent">
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a reply… (Cmd+Enter to send)"
          rows={4}
          className="w-full px-4 py-3 text-sm text-gray-800 placeholder-gray-400 resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-t border-gray-200">
          {onAiSuggest && (
            <button
              onClick={() => onAiSuggest(body)}
              className="flex items-center gap-1.5 text-xs text-brand-600 hover:text-brand-700 font-medium transition-colors"
            >
              <span className="text-base leading-none">✦</span>
              T4N AI
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-400">{body.length > 0 ? `${body.length} chars` : 'Cmd+Enter to send'}</span>
            <button
              onClick={send}
              disabled={sending || !body.trim()}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
            >
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
