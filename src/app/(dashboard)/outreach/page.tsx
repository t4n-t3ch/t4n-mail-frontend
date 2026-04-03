'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { isAuthenticated } from '../../../lib/auth';
import type { Workspace } from '../../../types/api';

const WORKSPACE_KEY = 't4n_workspace';

interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'paused' | 'done';
  createdAt: string;
  _count: { steps: number; enrollments: number };
}

const statusColor: Record<string, string> = { draft: '#555', active: '#F97316', paused: '#facc15', done: '#10B981' };

const s = {
  primaryBtn: (): React.CSSProperties => ({
    background: '#F97316', color: '#fff', border: 'none',
    borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
  }),
  outlineBtn: (): React.CSSProperties => ({
    background: 'transparent', color: '#888',
    border: '1px solid #333', borderRadius: 8,
    padding: '6px 14px', fontSize: 12, cursor: 'pointer',
  }),
  input: (): React.CSSProperties => ({
    width: '100%', padding: '10px 14px', fontSize: 14,
    borderRadius: 8, border: '1px solid #2e2e2e',
    background: '#161616', color: '#fff',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' as const,
  }),
};

export default function OutreachPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [tab, setTab] = useState<'campaigns' | 'generator'>('campaigns');

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/login'); return; }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) { setWorkspace(JSON.parse(stored)); return; }
    router.push('/inbox');
  }, [router]);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  // AI generator state
  const [recipientName, setRecipientName] = useState('');
  const [recipientCompany, setRecipientCompany] = useState('');
  const [recipientRole, setRecipientRole] = useState('');
  const [product, setProduct] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState<'formal' | 'casual' | 'sales'>('sales');
  const [result, setResult] = useState<string | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!workspace) return;
    api.get<Campaign[]>(`/api/workspaces/${workspace.id}/campaigns`)
      .then(setCampaigns).catch(console.error).finally(() => setLoading(false));
  }, [workspace]);

  async function createCampaign() {
    if (!workspace || !newName.trim()) return;
    setCreating(true);
    try {
      const c = await api.post<Campaign>(`/api/workspaces/${workspace.id}/campaigns`, { name: newName.trim() });
      setCampaigns(prev => [{ ...c, _count: { steps: 0, enrollments: 0 } }, ...prev]);
      setNewName(''); setShowCreate(false);
    } catch (e) { alert('Error: ' + e); }
    finally { setCreating(false); }
  }

  async function deleteCampaign(id: string) {
    if (!workspace || !confirm('Delete this campaign?')) return;
    await api.delete(`/api/workspaces/${workspace.id}/campaigns/${id}`);
    setCampaigns(prev => prev.filter(c => c.id !== id));
  }

  async function generate() {
    if (!workspace || !recipientName.trim() || !product.trim() || !goal.trim()) return;
    setGenLoading(true); setResult(null);
    try {
      const res = await api.post<{ output: string }>(`/api/workspaces/${workspace.id}/ai/generate-outreach`, {
        recipientName, recipientCompany, recipientRole, product, goal, tone,
      });
      setResult(res.output);
    } catch (e) { alert('Error: ' + e); }
    finally { setGenLoading(false); }
  }

  if (!workspace) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#161616', fontFamily: 'Inter, system-ui, sans-serif', color: '#fff' }}>
      <div style={{ padding: '14px 24px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600, marginRight: 16 }}>Outreach</span>
        {(['campaigns', 'generator'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: tab === t ? '#F97316' : '#242424', color: tab === t ? '#fff' : '#666',
            border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 500, cursor: 'pointer', textTransform: 'capitalize',
          }}>{t === 'generator' ? 'AI Generator' : t}</button>
        ))}
      </div>

      {tab === 'campaigns' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', maxWidth: 800 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, flex: 1 }}>Campaigns</h2>
            <button onClick={() => setShowCreate(true)} style={{ ...s.primaryBtn(), padding: '8px 16px', fontSize: 12 }}>+ New campaign</button>
          </div>

          {showCreate && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Campaign name..." onKeyDown={e => { if (e.key === 'Enter') createCampaign(); }}
                style={{ ...s.input(), fontSize: 13, padding: '8px 12px', flex: 1 }} />
              <button onClick={createCampaign} disabled={creating || !newName.trim()} style={{ ...s.primaryBtn(), padding: '8px 16px', fontSize: 12, opacity: creating || !newName.trim() ? 0.5 : 1 }}>
                {creating ? '...' : 'Create'}
              </button>
              <button onClick={() => setShowCreate(false)} style={s.outlineBtn()}>Cancel</button>
            </div>
          )}

          {loading && <p style={{ color: '#555', fontSize: 13 }}>Loading...</p>}
          {!loading && campaigns.length === 0 && <p style={{ color: '#555', fontSize: 13 }}>No campaigns yet. Create one to get started.</p>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {campaigns.map(c => (
              <div key={c.id} style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 10, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#ddd' }}>{c.name}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: (statusColor[c.status] ?? '#555') + '20', color: statusColor[c.status] ?? '#555', fontWeight: 500 }}>{c.status}</span>
                  </div>
                  <span style={{ fontSize: 12, color: '#555' }}>{c._count.steps} steps · {c._count.enrollments} contacts enrolled</span>
                </div>
                <button onClick={() => router.push(`/outreach/${c.id}`)} style={{ ...s.primaryBtn(), padding: '7px 14px', fontSize: 12 }}>Edit</button>
                <button onClick={() => deleteCampaign(c.id)} style={{ ...s.outlineBtn(), color: '#ef4444', borderColor: '#ef444440' }}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'generator' && (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', maxWidth: 580 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block' }}>Recipient name *</label>
                <input value={recipientName} onChange={e => setRecipientName(e.target.value)} placeholder="Jane Smith" style={s.input()} />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block' }}>Company</label>
                  <input value={recipientCompany} onChange={e => setRecipientCompany(e.target.value)} placeholder="Acme Corp" style={s.input()} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block' }}>Role</label>
                  <input value={recipientRole} onChange={e => setRecipientRole(e.target.value)} placeholder="Head of Marketing" style={s.input()} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block' }}>Product / service *</label>
                <input value={product} onChange={e => setProduct(e.target.value)} placeholder="T4N Mail" style={s.input()} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block' }}>Goal *</label>
                <input value={goal} onChange={e => setGoal(e.target.value)} placeholder="Book a demo call" style={s.input()} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['formal', 'casual', 'sales'] as const).map(t => (
                  <button key={t} onClick={() => setTone(t)} style={{
                    flex: 1, fontSize: 12, padding: '8px', borderRadius: 8, textTransform: 'capitalize', cursor: 'pointer',
                    border: `1px solid ${tone === t ? '#F97316' : '#2e2e2e'}`,
                    background: tone === t ? '#F9731615' : 'transparent', color: tone === t ? '#F97316' : '#666',
                  }}>{t}</button>
                ))}
              </div>
              <button onClick={generate} disabled={genLoading || !recipientName.trim() || !product.trim() || !goal.trim()}
                style={{ ...s.primaryBtn(), opacity: genLoading || !recipientName.trim() || !product.trim() || !goal.trim() ? 0.5 : 1 }}>
                {genLoading ? 'Generating...' : 'Generate outreach email'}
              </button>
            </div>
          </div>
          <div style={{ flex: 1, borderLeft: '1px solid #222', overflowY: 'auto', padding: '24px 32px', background: '#141414' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Preview</span>
              {result && <button onClick={() => { navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                style={{ ...s.outlineBtn(), color: copied ? '#F97316' : '#888' }}>{copied ? 'Copied!' : 'Copy'}</button>}
            </div>
            {!result && !genLoading && <p style={{ color: '#555', fontSize: 13, textAlign: 'center', padding: '40px 0' }}>Fill in the form to generate.</p>}
            {genLoading && <p style={{ color: '#F97316', fontSize: 13, textAlign: 'center', padding: '40px 0' }}>Generating...</p>}
            {result && <div style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 10, padding: 20, fontSize: 14, color: '#ccc', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{result}</div>}
          </div>
        </div>
      )}
    </div>
  );
}