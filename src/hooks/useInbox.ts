'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import type { Thread, ThreadStatus, PaginatedResponse } from '../types/api';

interface UseInboxOptions {
  workspaceId: string;
  status?: ThreadStatus;
  mailboxId?: string;
  pollInterval?: number;
}

export function useInbox({ workspaceId, status, mailboxId, pollInterval = 15000 }: UseInboxOptions) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (mailboxId) params.set('mailboxId', mailboxId);

      const data = await api.get<PaginatedResponse<Thread>>(
        `/api/workspaces/${workspaceId}/threads?${params.toString()}`
      );
      setThreads(data.threads);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load threads');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, status, mailboxId]);

  useEffect(() => {
    fetch();
    const interval = setInterval(fetch, pollInterval);
    return () => clearInterval(interval);
  }, [fetch, pollInterval]);

  return { threads, total, loading, error, refetch: fetch };
}
