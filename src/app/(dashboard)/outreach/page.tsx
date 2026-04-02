'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { isAuthenticated } from '../../../lib/auth';
import type { Workspace } from '../../../types/api';

const WORKSPACE_KEY = 't4n_workspace';

export default function OutreachPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/login'); return; }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) { setWorkspace(JSON.parse(stored)); return; }
    router.push('/inbox');
  }, [router]);

  const [recipientName, setRecipientName] = useState('');
  const [recipientCompany, setRecipientCompany] = useState('');
  const [recipientRole, setRecipientRole] = useState('');
  const [product, setProduct] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState<'formal' | 'casual' | 'sales'>('sales');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    if (!workspace || !recipientName.trim() || !product.trim() || !goal.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post<{ output: string }>(`/api/workspaces/${workspace.id}/ai/generate-outreach`, {
        recipientName, recipientCompany, recipientRole, product, goal, tone,
      });
      setResult(res.output);
    } catch (e) {
      alert('Error: ' + e);
    } finally {
      setLoading(false);
    }
  }

  function copyToClipboard() {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', fontSize: 14,
    borderRadius: 8, border: '1px solid #2e2e2e',
    background: '#161616', color: '#fff',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 4, display: 'block',
  };

  if (!workspace) return null;

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#161616', fontFamily: 'Inter, system-ui, sans-serif', color: '#fff' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px', maxWidth: 640 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 4px', color: '#fff' }}>AI outreach generator</h1>
          <p style={{ fontSize: 13, color: '#555', margin: 0 }}>Generate cold outreach emails with T4N AI. Fill in the details and hit generate.</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={labelStyle}>Recipient name *</label>
            <input value={recipientName} onChange={e => setRecipientName(e.target.value)} placeholder="Jane Smith" style={inputStyle} />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Company</label>
              <input value={recipientCompany} onChange={e => setRecipientCompany(e.target.value)} placeholder="Acme Corp" style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Role</label>
              <input value={recipientRole} onChange={e => setRecipientRole(e.target.value)} placeholder="Head of Marketing" style={inputStyle} />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Your product / service *</label>
            <input value={product} onChange={e => setProduct(e.target.value)} placeholder="T4N Mail — business inbox platform" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Goal of the email *</label>
            <input value={goal} onChange={e => setGoal(e.target.value)} placeholder="Book a 15-min demo call" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Tone</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['formal', 'casual', 'sales'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  style={{
                    flex: 1, fontSize: 12, fontWeight: 500, padding: '8px', borderRadius: 8,
                    border: `1px solid ${tone === t ? '#F97316' : '#2e2e2e'}`,
                    background: tone === t ? '#F9731615' : 'transparent',
                    color: tone === t ? '#F97316' : '#666',
                    cursor: 'pointer', textTransform: 'capitalize',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={generate}
            disabled={loading || !recipientName.trim() || !product.trim() || !goal.trim()}
            style={{
              background: '#F97316', color: '#fff', border: 'none', borderRadius: 8,
              padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
              opacity: loading || !recipientName.trim() || !product.trim() || !goal.trim() ? 0.5 : 1,
            }}
          >
            {loading ? 'Generating...' : 'Generate outreach email'}
          </button>
        </div>
      </div>

      <div style={{ flex: 1, borderLeft: '1px solid #222', overflowY: 'auto', padding: '32px 40px', background: '#141414' }}>
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, margin: 0, color: '#fff' }}>Preview</h2>
          {result && (
            <button onClick={copyToClipboard} style={{
              fontSize: 12, padding: '6px 14px', borderRadius: 8,
              border: '1px solid #333', background: copied ? '#F9731620' : 'transparent',
              color: copied ? '#F97316' : '#888', cursor: 'pointer',
            }}>
              {copied ? 'Copied!' : 'Copy to clipboard'}
            </button>
          )}
        </div>
        {!result && !loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>✉️</div>
            <p style={{ fontSize: 13, color: '#555' }}>Fill in the form and generate to see your email here.</p>
          </div>
        )}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ fontSize: 13, color: '#F97316' }}>Generating your outreach email...</p>
          </div>
        )}
        {result && (
          <div style={{
            background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 10,
            padding: 20, fontSize: 14, color: '#ccc', lineHeight: 1.7, whiteSpace: 'pre-wrap',
          }}>
            {result}
          </div>
        )}
      </div>
    </div>
  );
}