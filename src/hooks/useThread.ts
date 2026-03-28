'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import type { Thread, Message, InternalNote } from '../types/api';

interface ThreadDetail extends Thread {
  messages: Message[];
  internalNotes: InternalNote[];
}

export function useThread(workspaceId: string, threadId: string | null) {
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!threadId) { setThread(null); return; }
    setLoading(true);
    try {
      const data = await api.get<ThreadDetail>(
        `/api/workspaces/${workspaceId}/threads/${threadId}`
      );
      setThread(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load thread');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, threadId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { thread, loading, error, refetch: fetch };
}
