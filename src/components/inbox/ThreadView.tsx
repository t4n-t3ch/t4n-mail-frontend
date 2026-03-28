'use client';

import { useEffect, useRef, useState } from 'react';
import { useThread } from '../../hooks/useThread';
import { MessageBubble } from './MessageBubble';
import { ComposeBox } from './ComposeBox';
import { AiPanel } from './AiPanel';
import { InternalNotes } from './InternalNote';
import { AssignDropdown } from './AssignDropdown';
import { TagPicker } from './TagPicker';
import { StatusBadge } from './StatusBadge';
import { api } from '../../lib/api';
import type { ThreadStatus } from '../../types/api';

interface Props {
  workspaceId: string;
  threadId: string;
  currentUserId: string;
}

export function ThreadView({ workspaceId, threadId, currentUserId }: Props) {
  const { thread, loading, refetch } = useThread(workspaceId, threadId);
  const [composeBody, setComposeBody] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages load
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages.length]);

  async function setStatus(status: ThreadStatus) {
    await api.patch(`/api/workspaces/${workspaceId}/threads/${threadId}`, { status });
    refetch();
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
        Loading thread…
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
        Thread not found
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Main column */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Thread header */}
        <div className="flex items-center gap-3 px-6 py-3.5 border-b border-gray-200 bg-white flex-shrink-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-gray-900 truncate">{thread.subject}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {thread.contact?.email ?? 'Unknown'}
              {thread.contact?.company && ` · ${thread.contact.company}`}
            </p>
          </div>

          {/* Status actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <StatusBadge status={thread.status} />
            {thread.status === 'open' ? (
              <button
                onClick={() => setStatus('closed')}
                className="text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            ) : (
              <button
                onClick={() => setStatus('open')}
                className="text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white hover:bg-gray-50 transition-colors"
              >
                Reopen
              </button>
            )}
            <AssignDropdown
              workspaceId={workspaceId}
              threadId={threadId}
              assignedTo={thread.assignedTo}
              onAssigned={refetch}
            />
          </div>
        </div>

        {/* Tags row */}
        <div className="flex items-center gap-2 px-6 py-2 border-b border-gray-100 bg-white flex-shrink-0">
          <TagPicker
            workspaceId={workspaceId}
            threadId={threadId}
            threadTags={thread.threadTags ?? []}
            onChanged={refetch}
          />
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto custom-scroll px-6 py-6 space-y-5 bg-gray-50">
          {thread.messages.map(msg => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Compose */}
        <ComposeBox
          workspaceId={workspaceId}
          threadId={threadId}
          onSent={refetch}
          onAiSuggest={text => setComposeBody(text)}
        />
      </div>

      {/* Right sidebar */}
      <div className="w-72 flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto custom-scroll p-4 space-y-6">
        {/* AI Panel */}
        <AiPanel
          workspaceId={workspaceId}
          threadId={threadId}
          onUseSuggestion={text => setComposeBody(text)}
        />

        {/* Contact info */}
        {thread.contact && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</h3>
            <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1.5">
              <p className="font-medium text-gray-900">{thread.contact.name ?? thread.contact.email}</p>
              <p className="text-gray-500">{thread.contact.email}</p>
              {thread.contact.company && <p className="text-gray-500">{thread.contact.company}</p>}
            </div>
          </div>
        )}

        {/* Internal notes */}
        <InternalNotes
          workspaceId={workspaceId}
          threadId={threadId}
          notes={thread.internalNotes}
          currentUserId={currentUserId}
          onRefresh={refetch}
        />
      </div>
    </div>
  );
}
