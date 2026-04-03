'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { isAuthenticated } from '../../../lib/auth';
import type { Workspace, Contact } from '../../../types/api';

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

const s = {
  primaryBtn: (): React.CSSProperties => ({
    background: '#F97316', color: '#fff', border: 'none',
    borderRadius: 8, padding: '8px 20px',
    fontSize: 13, fontWeight: 600, cursor: 'pointer',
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

interface ContactDetail extends Contact {
  threads?: Array<{ id: string; subject: string; status: string; lastMessageAt: string | null }>;
}

export default function ContactsPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/login'); return; }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) { setWorkspace(JSON.parse(stored)); return; }
    router.push('/inbox');
  }, [router]);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ContactDetail | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [saving, setSaving] = useState(false);

  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!workspace) return;
    api.get<Contact[]>(`/api/workspaces/${workspace.id}/contacts`)
      .then(setContacts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [workspace]);

  useEffect(() => {
    if (!workspace || !selectedId) { setDetail(null); return; }
    api.get<ContactDetail>(`/api/workspaces/${workspace.id}/contacts/${selectedId}`)
      .then(setDetail)
      .catch(console.error);
  }, [workspace, selectedId]);

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase();
    return !q || c.email.toLowerCase().includes(q) || (c.name?.toLowerCase().includes(q)) || (c.company?.toLowerCase().includes(q));
  });

  async function addContact() {
    if (!workspace || !newEmail.trim()) return;
    setSaving(true);
    try {
      const contact = await api.post<Contact>(`/api/workspaces/${workspace.id}/contacts`, {
        email: newEmail.trim(), name: newName.trim() || undefined, company: newCompany.trim() || undefined,
      });
      setContacts(prev => [contact, ...prev]);
      setNewEmail(''); setNewName(''); setNewCompany(''); setShowAdd(false);
    } catch (e) { alert('Error: ' + e); }
    finally { setSaving(false); }
  }

  async function deleteContact(id: string) {
    if (!workspace || !confirm('Delete this contact?')) return;
    await api.delete(`/api/workspaces/${workspace.id}/contacts/${id}`);
    setContacts(prev => prev.filter(c => c.id !== id));
    if (selectedId === id) { setSelectedId(null); setDetail(null); }
  }

  async function handleCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !workspace) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim());
      const header = lines[0].toLowerCase();
      const emailIdx = header.split(',').findIndex(h => h.trim().includes('email'));
      const nameIdx = header.split(',').findIndex(h => h.trim().includes('name'));
      const companyIdx = header.split(',').findIndex(h => h.trim().includes('company'));
      if (emailIdx === -1) { alert('CSV must have an "email" column'); return; }

      const parsed = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        return { email: cols[emailIdx], name: nameIdx >= 0 ? cols[nameIdx] : undefined, company: companyIdx >= 0 ? cols[companyIdx] : undefined };
      }).filter(c => c.email && c.email.includes('@'));

      const res = await api.post<{ imported: number; failed: number }>(`/api/workspaces/${workspace.id}/contacts/import`, { contacts: parsed });
      alert(`Imported ${res.imported} contacts (${res.failed} failed)`);
      const refreshed = await api.get<Contact[]>(`/api/workspaces/${workspace.id}/contacts`);
      setContacts(refreshed);
    } catch (err) { alert('Import error: ' + err); }
    finally { setImporting(false); if (fileRef.current) fileRef.current.value = ''; }
  }

  if (!workspace) return null;

  const statusColor: Record<string, string> = { open: '#F97316', pending: '#facc15', closed: '#555' };

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#161616', fontFamily: 'Inter, system-ui, sans-serif', color: '#fff' }}>
      <div style={{ width: 360, minWidth: 360, borderRight: '1px solid #222', display: 'flex', flexDirection: 'column', background: '#181818' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>Contacts</span>
          <span style={{ fontSize: 12, color: '#555' }}>{contacts.length}</span>
        </div>
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #1e1e1e', display: 'flex', gap: 6 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search contacts..." style={{ ...s.input(), fontSize: 13, padding: '8px 12px' }} />
          <button onClick={() => setShowAdd(true)} style={{ ...s.primaryBtn(), padding: '8px 12px', fontSize: 12, whiteSpace: 'nowrap' }}>+ Add</button>
          <input ref={fileRef} type="file" accept=".csv" onChange={handleCSV} style={{ display: 'none' }} />
          <button onClick={() => fileRef.current?.click()} disabled={importing} style={{ ...s.outlineBtn(), whiteSpace: 'nowrap', opacity: importing ? 0.5 : 1 }}>
            {importing ? '...' : 'CSV'}
          </button>
        </div>

        {showAdd && (
          <div style={{ padding: 12, borderBottom: '1px solid #222', background: '#1a1a1a', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="Email *" style={{ ...s.input(), fontSize: 13, padding: '8px 12px' }} />
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Name" style={{ ...s.input(), fontSize: 13, padding: '8px 12px' }} />
            <input value={newCompany} onChange={e => setNewCompany(e.target.value)} placeholder="Company" style={{ ...s.input(), fontSize: 13, padding: '8px 12px' }} />
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={addContact} disabled={saving || !newEmail.trim()} style={{ ...s.primaryBtn(), flex: 1, padding: '7px', fontSize: 12, opacity: saving || !newEmail.trim() ? 0.5 : 1 }}>
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => setShowAdd(false)} style={{ ...s.outlineBtn() }}>Cancel</button>
            </div>
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading && <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: '#555' }}>Loading...</div>}
          {!loading && filtered.length === 0 && <div style={{ padding: 40, textAlign: 'center', fontSize: 13, color: '#555' }}>No contacts</div>}
          {filtered.map(c => (
            <button key={c.id} onClick={() => setSelectedId(c.id)} style={{
              width: '100%', textAlign: 'left', padding: '12px 16px',
              borderBottom: '1px solid #1e1e1e', border: 'none', cursor: 'pointer',
              borderLeft: selectedId === c.id ? '3px solid #F97316' : '3px solid transparent',
              background: selectedId === c.id ? '#F9731610' : 'transparent', display: 'block',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#2a2a2a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#888', flexShrink: 0 }}>
                  {initials(c.name ?? c.email)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: selectedId === c.id ? '#fff' : '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name ?? c.email}
                  </div>
                  <div style={{ fontSize: 11, color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.email}</div>
                </div>
                {c.company && <span style={{ fontSize: 11, color: '#444', flexShrink: 0 }}>{c.company}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {!selectedId ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 40 }}>👥</div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Select a contact</h3>
          <p style={{ margin: 0, fontSize: 13, color: '#555' }}>Choose from the list or add a new one.</p>
        </div>
      ) : detail ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#242424', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 600, color: '#F97316' }}>
              {initials(detail.name ?? detail.email)}
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{detail.name ?? detail.email}</h2>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: '#555' }}>{detail.email}{detail.company && ` · ${detail.company}`}</p>
            </div>
            <button onClick={() => deleteContact(detail.id)} style={{ ...s.outlineBtn(), color: '#ef4444', borderColor: '#ef444440' }}>Delete</button>
          </div>

          <div style={{ marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#444', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Added</span>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#888' }}>{new Date(detail.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>

          <div>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#444', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, display: 'block' }}>Thread history</span>
            {(!detail.threads || detail.threads.length === 0) && <p style={{ fontSize: 13, color: '#444', fontStyle: 'italic' }}>No threads yet.</p>}
            {detail.threads?.map(t => (
              <button key={t.id} onClick={() => router.push(`/inbox?thread=${t.id}`)} style={{
                width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: 6,
                background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 8, cursor: 'pointer', display: 'block',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#ddd' }}>{t.subject}</span>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: (statusColor[t.status] ?? '#555') + '20', color: statusColor[t.status] ?? '#555', fontWeight: 500 }}>{t.status}</span>
                </div>
                {t.lastMessageAt && <span style={{ fontSize: 11, color: '#444' }}>{relativeTime(t.lastMessageAt)}</span>}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#555' }}>Loading...</div>
      )}
    </div>
  );
}