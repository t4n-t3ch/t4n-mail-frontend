'use client';

import { useState } from 'react';
import { api } from '../lib/api';
import type { AiResult } from '../types/api';

type Tone = 'formal' | 'casual' | 'sales';

export function useAiSuggest(workspaceId: string) {
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggestReply(threadId: string, tone: Tone = 'formal') {
    setLoading(true);
    setSuggestion(null);
    setError(null);
    try {
      const result = await api.post<AiResult>(
        `/api/workspaces/${workspaceId}/ai/suggest-reply`,
        { threadId, tone }
      );
      setSuggestion(result.output);
      return result.output;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI suggestion failed');
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function summarise(threadId: string) {
    setLoading(true);
    setError(null);
    try {
      const result = await api.post<AiResult>(
        `/api/workspaces/${workspaceId}/ai/summarise`,
        { threadId }
      );
      setSuggestion(result.output);
      return result.output;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Summarise failed');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { suggestion, loading, error, suggestReply, summarise, clear: () => setSuggestion(null) };
}
