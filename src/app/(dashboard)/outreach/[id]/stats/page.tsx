'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { Workspace } from '@/types/api';

const WORKSPACE_KEY = 't4n_workspace';

interface CampaignStats {
  campaignId: string;
  campaignName: string;
  status: string;
  totals: {
    contacts: number;
    active: number;
    replied: number;
    completed: number;
  };
  rates: {
    replyRate: number;
    completionRate: number;
    activeRate: number;
  };
  progress: {
    totalSteps: number;
    avgStepsCompleted: number;
    percentComplete: number;
  };
  statusBreakdown: {
    active: number;
    replied: number;
    completed: number;
  };
}

const s = {
  container: (): React.CSSProperties => ({
    background: '#161616',
    minHeight: '100vh',
    fontFamily: 'Inter, system-ui, sans-serif',
    color: '#fff',
  }),
  card: (): React.CSSProperties => ({
    background: '#1e1e1e',
    border: '1px solid #2a2a2a',
    borderRadius: 12,
    padding: '20px',
  }),
  backBtn: (): React.CSSProperties => ({
    background: 'transparent',
    color: '#888',
    border: '1px solid #333',
    borderRadius: 8,
    padding: '6px 14px',
    fontSize: 12,
    cursor: 'pointer',
  }),
};

export default function CampaignStatsPage() {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id as string;
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [stats, setStats] = useState<CampaignStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    const stored = localStorage.getItem(WORKSPACE_KEY);
    if (stored) {
      setWorkspace(JSON.parse(stored));
    } else {
      router.push('/inbox');
    }
  }, [router]);

  useEffect(() => {
    if (!workspace || !campaignId) return;
    fetchStats();
  }, [workspace, campaignId]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await api.get<CampaignStats>(`/api/workspaces/${workspace!.id}/campaigns/${campaignId}/stats`);
      setStats(data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      setError('Failed to load campaign statistics');
    } finally {
      setLoading(false);
    }
  };

  if (!workspace) return null;
  if (loading) {
    return (
      <div style={s.container()}>
        <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading statistics...</div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div style={s.container()}>
        <div style={{ padding: 40 }}>
          <div style={{ background: '#2a1a1a', border: '1px solid #ef4444', borderRadius: 8, padding: 16, color: '#ef4444', marginBottom: 16 }}>
            {error || 'Campaign not found'}
          </div>
          <button onClick={() => router.back()} style={s.backBtn()}>← Go back</button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.container()}>
      {/* Header */}
      <div style={{ padding: '20px 24px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => router.back()} style={s.backBtn()}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>{stats.campaignName}</h1>
          <p style={{ fontSize: 12, color: '#666', margin: '4px 0 0' }}>Campaign performance metrics</p>
        </div>
        <span style={{
          fontSize: 11,
          padding: '3px 10px',
          borderRadius: 20,
          background: stats.status === 'active' ? '#F9731620' : '#555520',
          color: stats.status === 'active' ? '#F97316' : '#888',
          fontWeight: 500
        }}>
          {stats.status}
        </span>
      </div>

      {/* KPI Cards Row */}
      <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <div style={s.card()}>
          <div>
            <p style={{ fontSize: 12, color: '#666', margin: '0 0 8px' }}>Total Contacts</p>
            <p style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{stats.totals.contacts}</p>
          </div>
        </div>

        <div style={s.card()}>
          <div>
            <p style={{ fontSize: 12, color: '#666', margin: '0 0 8px' }}>Reply Rate</p>
            <p style={{ fontSize: 28, fontWeight: 700, margin: 0, color: stats.rates.replyRate > 10 ? '#10B981' : '#F97316' }}>
              {stats.rates.replyRate.toFixed(1)}%
            </p>
          </div>
        </div>

        <div style={s.card()}>
          <div>
            <p style={{ fontSize: 12, color: '#666', margin: '0 0 8px' }}>Completion Rate</p>
            <p style={{ fontSize: 28, fontWeight: 700, margin: 0, color: '#10B981' }}>
              {stats.rates.completionRate.toFixed(1)}%
            </p>
          </div>
        </div>

        <div style={s.card()}>
          <div>
            <p style={{ fontSize: 12, color: '#666', margin: '0 0 8px' }}>Active Rate</p>
            <p style={{ fontSize: 28, fontWeight: 700, margin: 0, color: '#3B82F6' }}>
              {stats.rates.activeRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div style={{ padding: '0 24px 24px' }}>
        <div style={s.card()}>
          <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 16px', color: '#ddd' }}>Sequence Progress</h3>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: '#888' }}>Average Steps Completed</span>
              <span>{stats.progress.avgStepsCompleted.toFixed(1)} / {stats.progress.totalSteps} steps</span>
            </div>
            <div style={{ background: '#2a2a2a', borderRadius: 4, height: 8, overflow: 'hidden' }}>
              <div style={{ width: `${stats.progress.percentComplete}%`, background: '#F97316', height: 8 }} />
            </div>
          </div>
        </div>
      </div>

      {/* Status Breakdown Section */}
      <div style={{ padding: '0 24px 24px' }}>
        <div style={s.card()}>
          <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 16px', color: '#ddd' }}>Enrollment Status</h3>
          
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: '#888' }}>Active</span>
              <span>{stats.statusBreakdown.active} ({stats.rates.activeRate.toFixed(1)}%)</span>
            </div>
            <div style={{ background: '#2a2a2a', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{ width: `${stats.rates.activeRate}%`, background: '#3B82F6', height: 6 }} />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: '#888' }}>Replied (Stopped)</span>
              <span>{stats.statusBreakdown.replied} ({stats.rates.replyRate.toFixed(1)}%)</span>
            </div>
            <div style={{ background: '#2a2a2a', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{ width: `${stats.rates.replyRate}%`, background: '#F59E0B', height: 6 }} />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: '#888' }}>Completed</span>
              <span>{stats.statusBreakdown.completed} ({stats.rates.completionRate.toFixed(1)}%)</span>
            </div>
            <div style={{ background: '#2a2a2a', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{ width: `${stats.rates.completionRate}%`, background: '#10B981', height: 6 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}