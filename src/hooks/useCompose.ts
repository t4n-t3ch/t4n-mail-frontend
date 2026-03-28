'use client';

import { useState } from 'react';
import { api } from '../lib/api';
import type { Message } from '../types/api';

export function useCompose(workspaceId: string, threadId: string, onSent?: () => void) {
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!body.trim()) return;
    setSending(true);
    setError(null);
    try {
      await api.post<Message>(
        `/api/workspaces/${workspaceId}/threads/${threadId}/messages`,
        { textBody: body }
      );
      setBody('');
      onSent?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  }

  return { body, setBody, send, sending, error };
}
