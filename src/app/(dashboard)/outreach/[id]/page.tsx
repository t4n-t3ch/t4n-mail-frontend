'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { Workspace, Contact } from '@/types/api';

const WORKSPACE_KEY = 't4n_workspace';

interface Step {
  id: string;
  stepNumber: number;
  subject: string;
  bodyHtml: string;
  delayDays: number;
}

interface Enrollment {
  id: string;
  contactId: string;
  currentStep: number;
  status: 'active' | 'replied' | 'unsubscribed' | 'done';
  nextSendAt: string | null;
  contact: Contact;
}

interface CampaignDetail {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'paused' | 'done';
  steps: Step[];
  enrollments: Enrollment[];
  _count: { steps: number; enrollments: number };
}

const statusColor: Record<string, string> = { draft: '#555', active: '#F97316', paused: '#facc15', done: '#10B981', replied: '#6366F1', unsubscribed: '#ef4444' };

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

export default function SequenceBuilderPage() {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id as string;
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/login'); return; }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) { setWorkspace(JSON.parse(stored)); return; }
    router.push('/inbox');
  }, [router]);

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<Contact[]>([]);

  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [stepSubject, setStepSubject] = useState('');
  const [stepBody, setStepBody] = useState('');
  const [stepDelay, setStepDelay] = useState(1);
  const [stepSaving, setStepSaving] = useState(false);
  const [showAddStep, setShowAddStep] = useState(false);

  const [showEnroll, setShowEnroll] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (!workspace || !campaignId) return;
    api.get<CampaignDetail>(`/api/workspaces/${workspace.id}/campaigns/${campaignId}`)
      .then(setCampaign).catch(console.error).finally(() => setLoading(false));
    api.get<Contact[]>(`/api/workspaces/${workspace.id}/contacts`)
      .then(setContacts).catch(console.error);
  }, [workspace, campaignId]);

  function startAddStep() {
    setEditingStep(null);
    setStepSubject(''); setStepBody(''); setStepDelay(1);
    setShowAddStep(true);
  }

  function startEditStep(step: Step) {
    setEditingStep(step);
    setStepSubject(step.subject); setStepBody(step.bodyHtml); setStepDelay(step.delayDays);
    setShowAddStep(true);
  }

  async function saveStep() {
    if (!workspace || !campaign || !stepSubject.trim() || !stepBody.trim()) return;
    setStepSaving(true);
    try {
      if (editingStep) {
        await api.patch(`/api/workspaces/${workspace.id}/campaigns/${campaignId}/steps/${editingStep.id}`, {
          subject: stepSubject, bodyHtml: stepBody, delayDays: stepDelay,
        });
      } else {
        const nextNum = (campaign.steps.length > 0 ? Math.max(...campaign.steps.map(s => s.stepNumber)) : 0) + 1;
        await api.post(`/api/workspaces/${workspace.id}/campaigns/${campaignId}/steps`, {
          stepNumber: nextNum, subject: stepSubject, bodyHtml: stepBody, delayDays: stepDelay,
        });
      }
      const refreshed = await api.get<CampaignDetail>(`/api/workspaces/${workspace.id}/campaigns/${campaignId}`);
      setCampaign(refreshed);
      setShowAddStep(false); setEditingStep(null);
    } catch (e) { alert('Error: ' + e); }
    finally { setStepSaving(false); }
  }

  async function deleteStep(stepId: string) {
    if (!workspace || !confirm('Delete this step?')) return;
    await api.delete(`/api/workspaces/${workspace.id}/campaigns/${campaignId}/steps/${stepId}`);
    const refreshed = await api.get<CampaignDetail>(`/api/workspaces/${workspace.id}/campaigns/${campaignId}`);
    setCampaign(refreshed);
  }

  async function toggleStatus() {
    if (!workspace || !campaign) return;
    const next = campaign.status === 'active' ? 'paused' : 'active';
    await api.patch(`/api/workspaces/${workspace.id}/campaigns/${campaignId}`, { status: next });
    setCampaign(prev => prev ? { ...prev, status: next } : prev);
  }

  async function enrollContacts() {
    if (!workspace || selectedContacts.size === 0) return;
    setEnrolling(true);
    try {
      await api.post(`/api/workspaces/${workspace.id}/campaigns/${campaignId}/enroll`, {
        contactIds: Array.from(selectedContacts),
      });
      const refreshed = await api.get<CampaignDetail>(`/api/workspaces/${workspace.id}/campaigns/${campaignId}`);
      setCampaign(refreshed);
      setShowEnroll(false); setSelectedContacts(new Set());
    } catch (e) { alert('Error: ' + e); }
    finally { setEnrolling(false); }
  }

  function toggleContact(id: string) {
    setSelectedContacts(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  if (!workspace) return null;
  if (loading) return <div style={{ padding: 40, color: '#555', fontSize: 13 }}>Loading...</div>;
  if (!campaign) return <div style={{ padding: 40, color: '#555', fontSize: 13 }}>Campaign not found.</div>;

  const enrolledIds = new Set(campaign.enrollments.map(e => e.contactId));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#161616', fontFamily: 'Inter, system-ui, sans-serif', color: '#fff' }}>
      <div style={{ padding: '14px 24px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => router.push('/outreach')} style={{ ...s.outlineBtn(), padding: '5px 10px' }}>←</button>
        <span style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>{campaign.name}</span>
        <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: (statusColor[campaign.status] ?? '#555') + '20', color: statusColor[campaign.status] ?? '#555', fontWeight: 500 }}>{campaign.status}</span>
        <button onClick={toggleStatus} style={s.outlineBtn()}>
          {campaign.status === 'active' ? 'Pause' : 'Activate'}
        </button>
        <button 
          onClick={() => router.push(`/outreach/${campaignId}/stats`)} 
          style={{ ...s.outlineBtn(), background: '#F97316', color: '#fff', borderColor: '#F97316' }}
        >
          View Stats
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, flex: 1 }}>Sequence steps</h3>
            <button onClick={startAddStep} style={{ ...s.primaryBtn(), padding: '6px 14px', fontSize: 12 }}>+ Add step</button>
          </div>

          {campaign.steps.length === 0 && !showAddStep && (
            <p style={{ color: '#555', fontSize: 13 }}>No steps yet. Add one to build your sequence.</p>
          )}

          {campaign.steps.map(step => (
            <div key={step.id} style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 10, padding: '14px 16px', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#F97316', color: '#fff', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{step.stepNumber}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#ddd', flex: 1 }}>{step.subject}</span>
                <span style={{ fontSize: 11, color: '#555' }}>Wait {step.delayDays}d</span>
                <button onClick={() => startEditStep(step)} style={{ ...s.outlineBtn(), padding: '4px 10px', fontSize: 11 }}>Edit</button>
                <button onClick={() => deleteStep(step.id)} style={{ ...s.outlineBtn(), padding: '4px 10px', fontSize: 11, color: '#ef4444', borderColor: '#ef444440' }}>Delete</button>
              </div>
              <div style={{ fontSize: 12, color: '#888', lineHeight: 1.5, maxHeight: 60, overflow: 'hidden' }}>{step.bodyHtml}</div>
            </div>
          ))}

          {showAddStep && (
            <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, padding: 16, marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888' }}>{editingStep ? `Edit step ${editingStep.stepNumber}` : 'New step'}</span>
              <input value={stepSubject} onChange={e => setStepSubject(e.target.value)} placeholder="Subject line" style={{ ...s.input(), fontSize: 13, padding: '8px 12px' }} />
              <textarea value={stepBody} onChange={e => setStepBody(e.target.value)} placeholder="Email body (HTML supported)" rows={6}
                style={{ ...s.input(), fontSize: 13, padding: '8px 12px', resize: 'vertical' as const }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#888' }}>Delay:</span>
                <input type="number" value={stepDelay} onChange={e => setStepDelay(parseInt(e.target.value) || 0)} min={0}
                  style={{ ...s.input(), width: 70, fontSize: 13, padding: '6px 10px' }} />
                <span style={{ fontSize: 12, color: '#555' }}>days after previous step</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={saveStep} disabled={stepSaving || !stepSubject.trim() || !stepBody.trim()}
                  style={{ ...s.primaryBtn(), padding: '7px 16px', fontSize: 12, opacity: stepSaving || !stepSubject.trim() || !stepBody.trim() ? 0.5 : 1 }}>
                  {stepSaving ? 'Saving...' : editingStep ? 'Update' : 'Add step'}
                </button>
                <button onClick={() => { setShowAddStep(false); setEditingStep(null); }} style={s.outlineBtn()}>Cancel</button>
              </div>
            </div>
          )}
        </div>

        <div style={{ width: 320, minWidth: 320, borderLeft: '1px solid #222', overflowY: 'auto', padding: '24px 20px', background: '#181818' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, flex: 1 }}>Enrolled contacts</h3>
            <button onClick={() => setShowEnroll(true)} style={{ ...s.primaryBtn(), padding: '6px 12px', fontSize: 11 }}>+ Enrol</button>
          </div>

          {campaign.enrollments.length === 0 && <p style={{ color: '#555', fontSize: 12 }}>No contacts enrolled yet.</p>}

          {campaign.enrollments.map(e => (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #1e1e1e' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.contact.name ?? e.contact.email}</div>
                <div style={{ fontSize: 11, color: '#555' }}>Step {e.currentStep}</div>
              </div>
              <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 20, background: (statusColor[e.status] ?? '#555') + '20', color: statusColor[e.status] ?? '#555', fontWeight: 500 }}>{e.status}</span>
            </div>
          ))}

          {showEnroll && (
            <div style={{ marginTop: 12, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, padding: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 8, display: 'block' }}>Select contacts to enrol</span>
              <div style={{ maxHeight: 200, overflowY: 'auto', marginBottom: 10 }}>
                {contacts.filter(c => !enrolledIds.has(c.id)).map(c => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', cursor: 'pointer', fontSize: 12, color: '#ccc' }}>
                    <input type="checkbox" checked={selectedContacts.has(c.id)} onChange={() => toggleContact(c.id)} />
                    {c.name ?? c.email}
                    <span style={{ fontSize: 11, color: '#555', marginLeft: 'auto' }}>{c.company ?? ''}</span>
                  </label>
                ))}
                {contacts.filter(c => !enrolledIds.has(c.id)).length === 0 && <p style={{ fontSize: 11, color: '#555' }}>All contacts already enrolled.</p>}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={enrollContacts} disabled={enrolling || selectedContacts.size === 0}
                  style={{ ...s.primaryBtn(), padding: '6px 12px', fontSize: 11, flex: 1, opacity: enrolling || selectedContacts.size === 0 ? 0.5 : 1 }}>
                  {enrolling ? '...' : `Enrol ${selectedContacts.size}`}
                </button>
                <button onClick={() => { setShowEnroll(false); setSelectedContacts(new Set()); }} style={{ ...s.outlineBtn(), fontSize: 11 }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}