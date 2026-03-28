'use client';

import { useState, useEffect } from 'react';
import { ThreadList } from '../../components/inbox/ThreadList';
import { ThreadView } from '../../components/inbox/ThreadView';
import { useInbox } from '../../hooks/useInbox';
import { getStoredUser } from '../../lib/auth';
import { api } from '../../lib/api';
import type { ThreadStatus, Workspace } from '../../types/api';

const WORKSPACE_KEY = 't4n_workspace';

export default function InboxPage() {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ThreadStatus | 'all'>('open');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [user] = useState(getStoredUser());

  // Load or create workspace on mount
  useEffect(() => {
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) {
      setWorkspace(JSON.parse(stored));
      return;
    }

    // Create a default workspace for new users
    if (user) {
      api.post<{ id: string; name: string; slug: string; ownerId: string; createdAt: string }>(
        '/api/workspaces',
        { name: `${user.name}'s Workspace` }
      )
        .then(ws => {
          setWorkspace(ws);
          localStorage.setItem(WORKSPACE_KEY, JSON.stringify(ws));
        })
        .catch(console.error);
    }
  }, [user]);

  const { threads, loading } = useInbox({
    workspaceId: workspace?.id ?? '',
    status: statusFilter === 'all' ? undefined : statusFilter,
  });

  if (!workspace) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
        Setting up your workspace…
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Thread list */}
      <ThreadList
        threads={threads}
        loading={loading}
        selectedId={selectedThreadId}
        onSelect={setSelectedThreadId}
        status={statusFilter}
        onStatusChange={setStatusFilter}
      />

      {/* Thread view or empty state */}
      {selectedThreadId ? (
        <ThreadView
          workspaceId={workspace.id}
          threadId={selectedThreadId}
          currentUserId={user?.id ?? ''}
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-gray-50">
          <div className="text-5xl mb-4">📬</div>
          <h3 className="text-base font-semibold text-gray-700 mb-1">Select a conversation</h3>
          <p className="text-sm text-gray-400 max-w-xs">
            Choose a thread from the list to read messages and reply.
          </p>
        </div>
      )}
    </div>
  );
}
