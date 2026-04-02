'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { getStoredUser, isAuthenticated, logout } from '../../../lib/auth';
import type { Thread, ThreadStatus, Message, Tag, ThreadTag, WorkspaceMember, InternalNote, Workspace } from '../../../types/api';

interface ActivityEvent {
  id: string;
  action: string;
  createdAt: string;
  user?: { id: string; name: string; email: string } | null;
  metadata?: Record<string, string> | null;
}

const WORKSPACE_KEY = 't4n_workspace';

function relativeTime(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function initials(name: string) {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
}

function fullDate(date: string) {
  return new Date(date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const statusColor: Record<string, string> = { open: '#F97316', pending: '#facc15', closed: '#555' };

function formatAction(action: string, metadata?: Record<string, string> | null): string {
  switch (action) {
    case 'status_changed': return `changed status to ${metadata?.to ?? ''}`;
    case 'assigned': return `assigned to ${metadata?.assigneeName ?? 'someone'}`;
    case 'unassigned': return 'unassigned the thread';
    case 'note_added': return 'added a note';
    case 'note_deleted': return 'deleted a note';
    case 'tag_added': return `added tag "${metadata?.tagName ?? ''}"`;
    case 'tag_removed': return `removed tag "${metadata?.tagName ?? ''}"`;
    case 'message_sent': return 'sent a reply';
    case 'message_received': return 'received a message';
    case 'thread_created': return 'created the thread';
    default: return action.replace(/_/g, ' ');
  }
}

const s = {
  btn: (active?: boolean): React.CSSProperties => ({
    background: active ? '#F97316' : '#242424',
    color: active ? '#fff' : '#666',
    border: 'none', borderRadius: 8, padding: '6px 12px',
    fontSize: 12, fontWeight: 500, cursor: 'pointer',
  }),
  outlineBtn: (): React.CSSProperties => ({
    background: 'transparent', color: '#888',
    border: '1px solid #333', borderRadius: 8,
    padding: '5px 12px', fontSize: 12, cursor: 'pointer',
  }),
  primaryBtn: (): React.CSSProperties => ({
    background: '#F97316', color: '#fff', border: 'none',
    borderRadius: 8, padding: '8px 20px',
    fontSize: 13, fontWeight: 600, cursor: 'pointer',
  }),
  input: (): React.CSSProperties => ({
    width: '100%', padding: '10px 14px', fontSize: 14,
    borderRadius: 8, border: '1px solid #2e2e2e',
    background: '#161616', color: '#fff',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  }),
  card: (): React.CSSProperties => ({
    background: '#242424', border: '1px solid #2a2a2a',
    borderRadius: 10, overflow: 'hidden',
  }),
  label: (): React.CSSProperties => ({
    fontSize: 11, fontWeight: 600, color: '#444',
    textTransform: 'uppercase', letterSpacing: '0.08em',
    margin: '0 0 8px', display: 'block',
  }),
};

// AI Panel Component
function AiPanel({ workspaceId, threadId, onUseSuggestion, onLoadingChange, onUsageUpdate }: {
  workspaceId: string;
  threadId: string | null;
  onUseSuggestion: (suggestion: string) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  onUsageUpdate?: (used: number, limit: number) => void;
}) {
  const [aiMode, setAiMode] = useState<'reply' | 'summary'>('reply');
  const [aiTone, setAiTone] = useState<'formal' | 'casual' | 'sales'>('formal');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const aiLoadingRef = useRef(false);
  const latestResultRef = useRef<string | null>(null);
  const lastThreadIdRef = useRef<string | null>(null);

  console.log("🔍 AiPanel render - threadId:", threadId);

  useEffect(() => {
    console.log("🔄 AiPanel thread changed - from:", lastThreadIdRef.current, "to:", threadId);
    if (lastThreadIdRef.current !== threadId) {
      setAiResult(null);
      latestResultRef.current = null;
      lastThreadIdRef.current = threadId;
    }
  }, [threadId]);

  async function runAi() {
    console.log("🚀 runAi START - threadId:", threadId, "workspaceId:", workspaceId);
    if (!workspaceId || !threadId) {
      console.log("❌ runAi ABORTED - missing workspaceId or threadId");
      return;
    }
    setAiLoading(true);
    aiLoadingRef.current = true;
    onLoadingChange?.(true);
    setAiResult(null);
    latestResultRef.current = null;
    try {
      const endpoint = aiMode === 'reply' ? 'suggest-reply' : 'summarise';
      const payload = aiMode === 'reply' ? { threadId, tone: aiTone } : { threadId };
      console.log("📡 API CALL - endpoint:", endpoint, "payload:", payload);
      const { data: res, headers: resHeaders } = await api.postWithHeaders<{ output: string }>(`/api/workspaces/${workspaceId}/ai/${endpoint}`, payload);
      const output = res?.output ?? '';
      const used = parseInt(resHeaders.get('x-ai-used') ?? '0', 10);
      const limit = parseInt(resHeaders.get('x-ai-limit') ?? '30', 10);
      onUsageUpdate?.(used, limit);
      console.log("✅ API RESPONSE - output length:", output.length, "preview:", output.substring(0, 100));
      setAiResult(output);
      latestResultRef.current = output;
    } catch (e) {
      console.error('❌ AI ERROR:', e);
      alert('AI error: ' + e);
    } finally {
      setAiLoading(false);
      aiLoadingRef.current = false;
      onLoadingChange?.(false);
      console.log("🏁 runAi FINISHED");
    }
  }

  const handleUseSuggestion = () => {
    const suggestion = latestResultRef.current || aiResult;
    console.log("📝 USE SUGGESTION - suggestion exists:", !!suggestion, "preview:", suggestion?.substring(0, 100));
    if (suggestion) {
      onUseSuggestion(suggestion);
      setAiResult(null);
      latestResultRef.current = null;
      console.log("✅ Suggestion sent to parent");
    }
  };

  async function rewriteWithTone(newTone: Tone) {
    if (!workspaceId || !threadId || !aiResult) return;
    setAiLoading(true);
    aiLoadingRef.current = true;
    onLoadingChange?.(true);
    try {
      const { data: res, headers: resHeaders } = await api.postWithHeaders<{ output: string }>(`/api/workspaces/${workspaceId}/ai/rewrite`, { threadId, text: aiResult, tone: newTone });
      const output = res?.output ?? '';
      const used = parseInt(resHeaders.get('x-ai-used') ?? '0', 10);
      const limit = parseInt(resHeaders.get('x-ai-limit') ?? '30', 10);
      onUsageUpdate?.(used, limit);
      setAiResult(output);
      latestResultRef.current = output;
      setAiTone(newTone);
    } catch (e) {
      console.error('❌ Rewrite error:', e);
      alert('Rewrite error: ' + e);
    } finally {
      setAiLoading(false);
      aiLoadingRef.current = false;
      onLoadingChange?.(false);
    }
  }

  type Tone = 'formal' | 'casual' | 'sales';

  const isDisabled = !threadId;
  console.log("🔘 Button disabled:", isDisabled, "threadId:", threadId);

  return (
    <div style={{ ...s.card(), opacity: isDisabled ? 0.5 : 1, flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderBottom: '1px solid #2a2a2a', background: '#1e1e1e' }}>
        <span style={{ color: '#F97316', fontSize: 16 }}>⚡</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#F97316' }}>T4N AI</span>
      </div>
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 4, background: '#111', borderRadius: 8, padding: 3 }}>
          {(['reply', 'summary'] as const).map(m => (
            <button
              key={m}
              onClick={() => { setAiMode(m); setAiResult(null); latestResultRef.current = null; }}
              disabled={isDisabled}
              style={{ ...s.btn(aiMode === m), flex: 1, padding: '6px 8px', borderRadius: 6, opacity: isDisabled ? 0.5 : 1, cursor: isDisabled ? 'not-allowed' : 'pointer' }}
            >
              {m === 'reply' ? 'Suggest reply' : 'Summarise'}
            </button>
          ))}
        </div>
        {aiMode === 'reply' && (
          <div style={{ display: 'flex', gap: 6 }}>
            {(['formal', 'casual', 'sales'] as const).map(t => (
              <button
                key={t}
                onClick={() => setAiTone(t)}
                disabled={isDisabled}
                style={{ flex: 1, fontSize: 11, fontWeight: 500, padding: '5px 4px', borderRadius: 6, border: `1px solid ${aiTone === t ? '#F97316' : '#2e2e2e'}`, background: aiTone === t ? '#F9731615' : 'transparent', color: aiTone === t ? '#F97316' : '#666', cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.5 : 1 }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={runAi}
          disabled={aiLoading || isDisabled}
          style={{ ...s.primaryBtn(), opacity: (aiLoading || isDisabled) ? 0.6 : 1, width: '100%', padding: '8px', cursor: isDisabled ? 'not-allowed' : 'pointer' }}
        >
          {aiLoading ? 'Generating...' : aiMode === 'reply' ? 'Generate reply' : 'Summarise thread'}
        </button>
      </div>
      {aiResult && !isDisabled && (
        <div style={{ margin: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 8, padding: 12, fontSize: 13, color: '#ccc', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: 300, overflowY: 'auto', minHeight: 80, wordWrap: 'break-word' }}>
            {aiResult?.split('\n').map((line, i) => (
              <span key={i}>
                {line}
                {i < aiResult.split('\n').length - 1 && <br />}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleUseSuggestion} style={{ ...s.primaryBtn(), flex: 1, padding: '7px', fontSize: 12 }}>Use this</button>
            <button onClick={() => setAiResult(null)} style={{ ...s.outlineBtn(), fontSize: 12 }}>Clear</button>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['formal', 'casual', 'sales'] as const).map(t => (
              <button
                key={t}
                onClick={() => rewriteWithTone(t)}
                disabled={aiLoading}
                style={{ flex: 1, fontSize: 10, padding: '4px', borderRadius: 6, border: `1px solid ${aiTone === t ? '#F97316' : '#2e2e2e'}`, background: aiTone === t ? '#F9731615' : 'transparent', color: aiTone === t ? '#F97316' : '#555', cursor: aiLoading ? 'not-allowed' : 'pointer', opacity: aiLoading ? 0.5 : 1 }}
              >
                Rewrite {t}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function InboxClient() {
  const router = useRouter();

  const [user] = useState(getStoredUser());
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/login'); return; }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) { setWorkspace(JSON.parse(stored)); return; }
    if (user) {
      api.get<Workspace[]>('/api/workspaces')
        .then((workspaces) => {
          if (workspaces.length > 0) {
            setWorkspace(workspaces[0]);
            localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspaces[0]));
          } else {
            api.post<Workspace>('/api/workspaces', { name: `${user.name}'s Workspace` })
              .then((ws: Workspace) => { setWorkspace(ws); localStorage.setItem(WORKSPACE_KEY, JSON.stringify(ws)); })
              .catch(console.error);
          }
        })
        .catch(console.error);
    }
  }, [user, router]);

  const [threads, setThreads] = useState<Thread[]>([]);
  const [statusFilter, setStatusFilter] = useState<ThreadStatus | 'all'>('open');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(true);

  const fetchThreads = useCallback(async () => {
    if (!workspace) return;
    try {
      const params = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
      const data = await api.get<{ threads: Thread[] }>(`/api/workspaces/${workspace.id}/threads${params}`);
      setThreads(data.threads);
    } catch (e) { console.error(e); }
    finally { setListLoading(false); }
  }, [workspace, statusFilter]);

  useEffect(() => { fetchThreads(); const t = setInterval(fetchThreads, 15000); return () => clearInterval(t); }, [fetchThreads]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [threadTags, setThreadTags] = useState<ThreadTag[]>([]);
  const [thread, setThread] = useState<Thread | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [aiHistory, setAiHistory] = useState<Array<{ id: string; promptType: string; output: string; model: string; createdAt: string }>>([]);
  const [aiUsage, setAiUsage] = useState<{ used: number; limit: number } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const aiLoadingRef = useRef(false); // Add this line

  const fetchThread = useCallback(async (skipLoadingState?: boolean) => {
    if (!workspace || !selectedId) return;

    // Check if AI is loading - don't fetch thread during AI generation
    if (aiLoadingRef.current) {
      console.log("⏸️ Skipping fetchThread - AI is loading");
      return;
    }

    if (!skipLoadingState) setThreadLoading(true);
    try {
      const data = await api.get<Thread & { messages: Message[]; internalNotes: InternalNote[]; threadTags: ThreadTag[] }>(
        `/api/workspaces/${workspace.id}/threads/${selectedId}`
      );
      setThread(data);
      setMessages(data.messages);
      setNotes(data.internalNotes);
      setThreadTags(data.threadTags);
      setActivity((data as any).activity ?? []);
      setAiHistory((data as any).aiGenerations ?? []);
    } catch (e) { console.error(e); }
    finally { setThreadLoading(false); }
  }, [workspace, selectedId]);

  useEffect(() => { fetchThread(); }, [fetchThread]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setBody('');
  }, [selectedId]);

  useEffect(() => {
    if (body) {
      const textarea = document.querySelector('textarea');
      if (textarea && textarea.value !== body) {
        textarea.value = body;
        const event = new Event('input', { bubbles: true });
        textarea.dispatchEvent(event);
      }
    }
  }, [body, selectedId]);

  async function sendReply() {
    if (!workspace || !selectedId || !body.trim()) return;
    setSending(true);
    try {
      await api.post(`/api/workspaces/${workspace.id}/threads/${selectedId}/messages`, { textBody: body });
      setBody('');
      fetchThread();
      fetchThreads();
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  }

  const [noteContent, setNoteContent] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);

  async function addNote() {
    if (!workspace || !selectedId || !noteContent.trim()) return;
    setNoteSaving(true);
    try {
      await api.post(`/api/workspaces/${workspace.id}/threads/${selectedId}/notes`, { content: noteContent });
      setNoteContent('');
      fetchThread();
    } catch (e) { console.error(e); }
    finally { setNoteSaving(false); }
  }

  async function deleteNote(noteId: string) {
    if (!workspace || !selectedId) return;
    await api.delete(`/api/workspaces/${workspace.id}/threads/${selectedId}/notes/${noteId}`);
    fetchThread();
  }

  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#F97316');
  const [creatingTag, setCreatingTag] = useState(false);

  const TAG_COLORS = ['#F97316', '#10B981', '#6366F1', '#facc15', '#ef4444', '#06b6d4', '#ec4899', '#8B5CF6'];

  useEffect(() => {
    if (!workspace) return;
    api.get<Tag[]>(`/api/workspaces/${workspace.id}/tags`).then(setAllTags).catch(console.error);
  }, [workspace]);

  async function createTag() {
    if (!workspace || !newTagName.trim()) return;
    setCreatingTag(true);
    try {
      const tag = await api.post<Tag>(`/api/workspaces/${workspace.id}/tags`, { name: newTagName.trim(), color: newTagColor });
      setAllTags(prev => [...prev, tag]);
      setNewTagName('');
      if (selectedId) {
        await api.post(`/api/workspaces/${workspace.id}/threads/${selectedId}/tags`, { tagId: tag.id });
        fetchThread();
      }
    } catch (e) { console.error(e); }
    finally { setCreatingTag(false); }
  }

  async function toggleTag(tagId: string) {
    if (!workspace || !selectedId) return;
    const exists = threadTags.some(tt => tt.tagId === tagId);
    try {
      if (exists) {
        await api.delete(`/api/workspaces/${workspace.id}/threads/${selectedId}/tags/${tagId}`);
      } else {
        await api.post(`/api/workspaces/${workspace.id}/threads/${selectedId}/tags`, { tagId });
      }
      fetchThread();
    } catch (e) { console.error(e); }
  }

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);

  useEffect(() => {
    if (!workspace) return;
    api.get<WorkspaceMember[]>(`/api/workspaces/${workspace.id}/members`).then(setMembers).catch(console.error);
  }, [workspace]);

  async function assignThread(userId: string | null) {
    if (!workspace || !selectedId) return;
    await api.patch(`/api/workspaces/${workspace.id}/threads/${selectedId}`, { assignedTo: userId });
    setAssignOpen(false);
    fetchThread();
    fetchThreads();
  }

  async function setStatus(status: ThreadStatus) {
    if (!workspace || !selectedId) return;
    await api.patch(`/api/workspaces/${workspace.id}/threads/${selectedId}`, { status });
    fetchThread();
    fetchThreads();
  }

  const [userMenuOpen, setUserMenuOpen] = useState(false);

  if (!workspace) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#161616', color: '#555', fontSize: 14 }}>
      Setting up workspace...
    </div>
  );

  const assigned = members.find(m => m.user.id === thread?.assignedTo);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#161616', fontFamily: 'Inter, system-ui, sans-serif' }}>

      <aside style={{ width: 220, minWidth: 220, background: '#111', borderRight: '1px solid #222', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: 16, borderBottom: '1px solid #222' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/t4n-logo.png" alt="T4N" style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'contain', background: 'transparent', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{workspace.name}</div>
              <div style={{ fontSize: 11, color: '#555' }}>T4N Mail</div>
            </div>
          </div>
        </div>

        <nav style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {[
            { href: '/inbox', label: 'Inbox', active: true },
            { href: '/contacts', label: 'Contacts', active: false },
            { href: '/outreach', label: 'Outreach', active: false },
            { href: '/settings', label: 'Settings', active: false },
          ].map(item => (
            <a key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
              borderRadius: 8, fontSize: 13, fontWeight: 500, textDecoration: 'none',
              color: item.active ? '#F97316' : '#777',
              background: item.active ? '#F9731615' : 'transparent',
            }}>
              {item.label}
              {item.active && <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: '#F97316' }} />}
            </a>
          ))}
        </nav>

        <div style={{ padding: 8, borderTop: '1px solid #222' }}>
          <button onClick={() => logout()} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, width: '100%', fontSize: 13, color: '#666', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
            Sign out
          </button>
        </div>
      </aside>

      <div style={{ width: 300, minWidth: 300, background: '#181818', borderRight: '1px solid #222', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Inbox</span>
          <div style={{ position: 'relative' }}>
            <button onClick={() => setUserMenuOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}>
              <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#fff' }}>
                {user ? initials(user.name) : '?'}
              </div>
            </button>
            {userMenuOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setUserMenuOpen(false)} />
                <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, width: 200, background: '#242424', border: '1px solid #333', borderRadius: 10, zIndex: 20, overflow: 'hidden', boxShadow: '0 8px 32px #0008' }}>
                  <div style={{ padding: '10px 14px', borderBottom: '1px solid #2e2e2e' }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>{user?.name}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#555' }}>{user?.email}</p>
                  </div>
                  <button onClick={() => logout()} style={{ width: '100%', textAlign: 'left', padding: '10px 14px', fontSize: 13, color: '#F97316', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div style={{ padding: '8px 10px', borderBottom: '1px solid #1e1e1e', display: 'flex', gap: 4 }}>
          {(['all', 'open', 'pending', 'closed'] as const).map(f => (
            <button key={f} onClick={() => setStatusFilter(f)} style={{ ...s.btn(statusFilter === f), flex: 1, padding: '5px 4px', textTransform: 'capitalize' }}>{f}</button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {listLoading && <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: '#555' }}>Loading...</div>}
          {!listLoading && threads.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: '#555' }}>No threads here</div>
            </div>
          )}
          {threads.map(t => {
            const sel = selectedId === t.id;
            return (
              <button key={t.id} onClick={() => setSelectedId(t.id)} style={{
                width: '100%', textAlign: 'left', padding: '13px 16px',
                borderBottom: '1px solid #1e1e1e', border: 'none', cursor: 'pointer',
                borderLeft: sel ? '3px solid #F97316' : '3px solid transparent',
                background: sel ? '#F9731610' : 'transparent',
                display: 'block',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: sel ? '#fff' : '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>
                    {t.contact?.name ?? t.contact?.email ?? 'Unknown'}
                  </span>
                  <span style={{ fontSize: 11, color: '#444', flexShrink: 0 }}>
                    {t.lastMessageAt ? relativeTime(t.lastMessageAt) : ''}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 7 }}>{t.subject}</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: (statusColor[t.status] ?? '#555') + '20', color: statusColor[t.status] ?? '#555', fontWeight: 500 }}>
                    {t.status}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {!selectedId ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, background: '#161616', position: 'relative', overflow: 'hidden' }}>
          <img src="/t4n-mail-logo.png" alt="" style={{ position: 'absolute', width: 380, height: 380, objectFit: 'contain', opacity: 0.35, pointerEvents: 'none', userSelect: 'none', mixBlendMode: 'lighten' }} />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#fff', position: 'relative', zIndex: 1 }}>Select a conversation</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#555', position: 'relative', zIndex: 1 }}>Choose a thread from the list to read and reply.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid #222', background: '#1a1a1a', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {thread?.subject ?? ''}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#555' }}>
                  {thread?.contact?.email}{thread?.contact?.company && ` · ${thread.contact.company}`}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                {thread && (
                  <span style={{ fontSize: 11, fontWeight: 500, padding: '3px 10px', borderRadius: 20, background: (statusColor[thread.status] ?? '#555') + '20', color: statusColor[thread.status] ?? '#555' }}>
                    {thread.status}
                  </span>
                )}
                <button onClick={() => setStatus(thread?.status === 'open' ? 'closed' : 'open')} style={{ ...s.outlineBtn(), fontSize: 12 }}>
                  {thread?.status === 'open' ? 'Close' : 'Reopen'}
                </button>

                <div style={{ position: 'relative' }}>
                  <button onClick={() => setAssignOpen(o => !o)} style={{ ...s.outlineBtn(), display: 'flex', alignItems: 'center', gap: 6 }}>
                    {assigned ? (
                      <>
                        <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#F97316', color: '#fff', fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {initials(assigned.user.name)}
                        </span>
                        {assigned.user.name}
                      </>
                    ) : 'Unassigned'}
                    <span style={{ fontSize: 10, color: '#444' }}>▾</span>
                  </button>
                  {assignOpen && (
                    <>
                      <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setAssignOpen(false)} />
                      <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, width: 200, background: '#242424', border: '1px solid #333', borderRadius: 10, zIndex: 20, overflow: 'hidden', boxShadow: '0 8px 32px #0008' }}>
                        <button onClick={() => assignThread(null)} style={{ width: '100%', textAlign: 'left', padding: '8px 12px', fontSize: 12, color: '#666', background: 'transparent', border: 'none', cursor: 'pointer' }}>Unassign</button>
                        <div style={{ borderTop: '1px solid #2e2e2e' }} />
                        {members.map(m => (
                          <button key={m.user.id} onClick={() => assignThread(m.user.id)} style={{ width: '100%', textAlign: 'left', padding: '8px 12px', fontSize: 12, color: '#ddd', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#F97316', color: '#fff', fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{initials(m.user.name)}</span>
                            {m.user.name}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div style={{ padding: '7px 20px', borderBottom: '1px solid #1e1e1e', background: '#161616', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', flexShrink: 0, position: 'relative' }}>
              {threadTags.map(tt => (
                <span key={tt.tagId} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: (tt.tag.color ?? '#555') + '20', color: tt.tag.color ?? '#555', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {tt.tag.name}
                  <button onClick={() => toggleTag(tt.tagId)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: 11, lineHeight: 1 }}>×</button>
                </span>
              ))}
              <button onClick={() => setTagPickerOpen(o => !o)} style={{ fontSize: 11, color: '#555', background: 'transparent', border: '1px dashed #333', borderRadius: 20, padding: '2px 8px', cursor: 'pointer' }}>+ Tag</button>
              {tagPickerOpen && (
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 10 }} onClick={() => setTagPickerOpen(false)} />
                  <div style={{ position: 'absolute', left: 20, top: '100%', marginTop: 4, width: 220, background: '#242424', border: '1px solid #333', borderRadius: 10, zIndex: 20, padding: 8, boxShadow: '0 8px 32px #0008' }}>
                    {allTags.map(tag => {
                      const active = threadTags.some(tt => tt.tagId === tag.id);
                      return (
                        <button key={tag.id} onClick={() => toggleTag(tag.id)} style={{ width: '100%', textAlign: 'left', padding: '6px 8px', fontSize: 12, color: active ? tag.color : '#888', background: active ? (tag.color + '15') : 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: tag.color }} />
                          {tag.name}
                          {active && <span style={{ marginLeft: 'auto', fontSize: 10 }}>✓</span>}
                        </button>
                      );
                    })}
                    <div style={{ borderTop: '1px solid #2e2e2e', marginTop: 4, paddingTop: 6, display: 'flex', gap: 4 }}>
                      <input value={newTagName} onChange={e => setNewTagName(e.target.value)} placeholder="New tag..." onKeyDown={e => { if (e.key === 'Enter') createTag(); }} style={{ flex: 1, padding: '4px 8px', fontSize: 11, background: '#161616', border: '1px solid #2e2e2e', borderRadius: 6, color: '#fff', outline: 'none' }} />
                      <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                        {TAG_COLORS.map(c => (
                          <button key={c} onClick={() => setNewTagColor(c)} style={{ width: 14, height: 14, borderRadius: '50%', background: c, border: newTagColor === c ? '2px solid #fff' : '2px solid transparent', cursor: 'pointer', padding: 0 }} />
                        ))}
                      </div>
                      <button onClick={createTag} disabled={creatingTag || !newTagName.trim()} style={{ fontSize: 11, padding: '4px 8px', background: '#F97316', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', opacity: creatingTag || !newTagName.trim() ? 0.4 : 1 }}>Add</button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20, background: '#141414' }}>
              {threadLoading && <div style={{ textAlign: 'center', color: '#555', fontSize: 13 }}>Loading...</div>}
              {messages.map(msg => {
                const isOut = msg.direction === 'outbound';
                return (
                  <div key={msg.id} style={{ display: 'flex', gap: 10, flexDirection: isOut ? 'row-reverse' : 'row' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0, background: isOut ? '#F97316' : '#2a2a2a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#fff' }}>
                      {initials(msg.fromEmail.split('@')[0] ?? '?')}
                    </div>
                    <div style={{ maxWidth: '72%', display: 'flex', flexDirection: 'column', alignItems: isOut ? 'flex-end' : 'flex-start', gap: 4 }}>
                      <div style={{ padding: '10px 14px', fontSize: 14, lineHeight: 1.6, background: isOut ? '#F97316' : '#242424', color: isOut ? '#fff' : '#ddd', borderRadius: isOut ? '16px 16px 4px 16px' : '16px 16px 16px 4px' }}>
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{msg.textBody ?? msg.htmlBody ?? '(empty)'}</p>
                      </div>
                      <div style={{ fontSize: 11, color: '#444' }}>{fullDate(msg.createdAt)}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <div style={{ borderTop: '1px solid #222', padding: 16, background: '#1a1a1a', flexShrink: 0 }}>
              <div style={{ border: '1px solid #2e2e2e', borderRadius: 10, overflow: 'hidden', background: '#222' }}>
                <textarea
                  key={selectedId}
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') sendReply(); }}
                  placeholder="Write a reply... (Ctrl+Enter to send)"
                  rows={4}
                  style={{ width: '100%', padding: '12px 16px', fontSize: 14, background: 'transparent', color: '#e0e0e0', border: 'none', resize: 'none', outline: 'none', fontFamily: 'inherit', lineHeight: 1.6, boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderTop: '1px solid #2a2a2a', background: '#1a1a1a' }}>
                  <span style={{ fontSize: 12, color: '#444' }}>{body.length > 0 ? `${body.length} chars` : 'Ctrl+Enter to send'}</span>
                  <button onClick={sendReply} disabled={sending || !body.trim()} style={{ ...s.primaryBtn(), opacity: sending || !body.trim() ? 0.4 : 1, padding: '7px 20px' }}>
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div style={{ width: 280, flexShrink: 0, borderLeft: '1px solid #222', background: '#161616', overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <AiPanel
              key={selectedId}
              workspaceId={workspace.id}
              threadId={selectedId}
              onUseSuggestion={(suggestion) => {
                console.log("📨 PARENT RECEIVED suggestion:", suggestion?.substring(0, 100));
                setBody(suggestion);
              }}
              onLoadingChange={(isLoading) => {
                aiLoadingRef.current = isLoading;
                console.log("🔄 AI Loading state changed:", isLoading);
              }}
              onUsageUpdate={(used, limit) => setAiUsage({ used, limit })}
            />
            {aiUsage && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 4px' }}>
                <div style={{ flex: 1, height: 4, background: '#242424', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 2, background: aiUsage.used / aiUsage.limit > 0.8 ? '#ef4444' : '#F97316', width: `${Math.min(100, (aiUsage.used / aiUsage.limit) * 100)}%`, transition: 'width 0.3s' }} />
                </div>
                <span style={{ fontSize: 10, color: '#555', flexShrink: 0 }}>{aiUsage.used}/{aiUsage.limit}</span>
              </div>
            )}

            {thread?.contact && (
              <div>
                <span style={{ ...s.label() }}>Contact</span>
                <div style={{ ...s.card(), padding: 12, fontSize: 13 }}>
                  <p style={{ margin: '0 0 4px', fontWeight: 600, color: '#e0e0e0' }}>{thread.contact.name ?? thread.contact.email}</p>
                  <p style={{ margin: '0 0 2px', color: '#666' }}>{thread.contact.email}</p>
                  {thread.contact.company && <p style={{ margin: 0, color: '#666' }}>{thread.contact.company}</p>}
                </div>
              </div>
            )}

            <div>
              <span style={{ ...s.label() }}>Activity</span>
              {activity.length === 0 && <p style={{ fontSize: 12, color: '#444', fontStyle: 'italic', margin: '0 0 10px' }}>No activity yet.</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                {activity.map(event => (
                  <div key={event.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#F97316', flexShrink: 0, marginTop: 6 }} />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 12, color: '#aaa' }}>
                        {event.user?.name ?? 'System'}{' '}
                        <span style={{ color: '#555' }}>{formatAction(event.action, event.metadata)}</span>
                      </span>
                      <span style={{ fontSize: 11, color: '#444', display: 'block' }}>{relativeTime(event.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {aiHistory.length > 0 && (
              <div>
                <span style={{ ...s.label() }}>AI History</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {aiHistory.map(gen => (
                    <div key={gen.id} style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 8, padding: '8px 10px', cursor: 'pointer' }} onClick={() => setBody(gen.output)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#F97316', textTransform: 'capitalize' }}>{gen.promptType}</span>
                        <span style={{ fontSize: 10, color: '#444' }}>{relativeTime(gen.createdAt)}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 11, color: '#888', lineHeight: 1.4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{gen.output}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span style={{ ...s.label() }}>Internal notes</span>
              {notes.length === 0 && <p style={{ fontSize: 12, color: '#444', fontStyle: 'italic', margin: '0 0 10px' }}>No notes yet.</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                {notes.map(note => (
                  <div key={note.id} style={{ background: '#F9731608', border: '1px solid #F9731625', borderRadius: 8, padding: '10px 12px' }}>
                    <p style={{ margin: '0 0 6px', fontSize: 13, color: '#ccc', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{note.content}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: '#555' }}>{note.author.name} &middot; {relativeTime(note.createdAt)}</span>
                      {note.author.id === user?.id && (
                        <button onClick={() => deleteNote(note.id)} style={{ fontSize: 11, color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer' }}>Delete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <textarea value={noteContent} onChange={e => setNoteContent(e.target.value)} placeholder="Add a private note..." rows={2}
                style={{ ...s.input(), fontSize: 13, resize: 'none', marginBottom: 6 }}
              />
              <button onClick={addNote} disabled={noteSaving || !noteContent.trim()} style={{ ...s.primaryBtn(), width: '100%', padding: '7px', fontSize: 12, opacity: noteSaving || !noteContent.trim() ? 0.4 : 1 }}>
                {noteSaving ? 'Saving...' : 'Add note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}