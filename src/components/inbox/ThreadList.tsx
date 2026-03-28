'use client';

import { cn, relativeTime, truncate } from '../../lib/utils';
import { StatusBadge } from './StatusBadge';
import type { Thread, ThreadStatus } from '../../types/api';

interface Props {
  threads: Thread[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  status: ThreadStatus | 'all';
  onStatusChange: (s: ThreadStatus | 'all') => void;
}

const FILTERS: { label: string; value: ThreadStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Pending', value: 'pending' },
  { label: 'Closed', value: 'closed' },
];

export function ThreadList({ threads, loading, selectedId, onSelect, status, onStatusChange }: Props) {
  return (
    <div className="flex flex-col h-full border-r border-gray-200 bg-white" style={{ width: 320 }}>
      {/* Filter bar */}
      <div className="flex gap-0.5 px-3 py-2.5 border-b border-gray-100">
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => onStatusChange(f.value)}
            className={cn(
              'flex-1 text-xs font-medium py-1.5 rounded-lg transition-colors',
              status === f.value
                ? 'bg-brand-600 text-white'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Thread items */}
      <div className="flex-1 overflow-y-auto custom-scroll">
        {loading && (
          <div className="flex items-center justify-center h-24 text-sm text-gray-400">Loading…</div>
        )}

        {!loading && threads.length === 0 && (
          <div className="flex flex-col items-center justify-center h-48 text-sm text-gray-400 gap-2">
            <span className="text-3xl">📭</span>
            <span>No threads here</span>
          </div>
        )}

        {threads.map(thread => (
          <button
            key={thread.id}
            onClick={() => onSelect(thread.id)}
            className={cn(
              'w-full text-left px-4 py-3.5 border-b border-gray-100 hover:bg-gray-50 transition-colors',
              selectedId === thread.id && 'bg-brand-50 border-l-2 border-l-brand-500'
            )}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <span className="text-sm font-medium text-gray-900 truncate flex-1">
                {thread.contact?.name ?? thread.contact?.email ?? 'Unknown sender'}
              </span>
              <span className="text-xs text-gray-400 flex-shrink-0">
                {thread.lastMessageAt ? relativeTime(thread.lastMessageAt) : ''}
              </span>
            </div>
            <p className="text-xs text-gray-600 truncate mb-2">{thread.subject}</p>
            <div className="flex items-center gap-2">
              <StatusBadge status={thread.status} />
              {thread.threadTags?.map(tt => (
                <span
                  key={tt.tagId}
                  className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                  style={{ background: tt.tag.color + '22', color: tt.tag.color }}
                >
                  {tt.tag.name}
                </span>
              ))}
              {thread._count && thread._count.messages > 0 && (
                <span className="ml-auto text-xs text-gray-400">{thread._count.messages} msgs</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
