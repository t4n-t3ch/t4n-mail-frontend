'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import type { Workspace } from '@/types/api';

const WORKSPACE_KEY = 't4n_workspace';

interface Domain {
  id: string;
  domain: string;
  status: 'pending' | 'verified' | 'failed';
  dnsRecords?: {
    type: string;
    name: string;
    value: string;
  }[];
  createdAt: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDomain, setShowAddDomain] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [adding, setAdding] = useState(false);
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
    if (workspace) {
      fetchDomains();
    }
  }, [workspace]);

  const fetchDomains = async () => {
    try {
      const data = await api.get<Domain[]>(`/api/workspaces/${workspace!.id}/domains`);
      setDomains(data);
    } catch (err) {
      console.error('Failed to fetch domains:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;
    
    setAdding(true);
    setError(null);
    
    try {
      const domain = await api.post<Domain>(`/api/workspaces/${workspace!.id}/domains`, {
        domain: newDomain.trim().toLowerCase(),
      });
      setDomains([domain, ...domains]);
      setShowAddDomain(false);
      setNewDomain('');
    } catch (err: any) {
      setError(err.message || 'Failed to add domain');
    } finally {
      setAdding(false);
    }
  };

  const handleVerifyDomain = async (domainId: string) => {
    try {
      const result = await api.post<{ verified: boolean }>(
        `/api/workspaces/${workspace!.id}/domains/${domainId}/verify`,
        {}
      );
      if (result.verified) {
        // Refresh domains list
        fetchDomains();
      }
    } catch (err) {
      console.error('Verification failed:', err);
    }
  };

  const handleDeleteDomain = async (domainId: string) => {
    if (!confirm('Remove this domain? You won\'t be able to send from it.')) return;
    
    try {
      await api.delete(`/api/workspaces/${workspace!.id}/domains/${domainId}`);
      setDomains(domains.filter(d => d.id !== domainId));
    } catch (err) {
      console.error('Failed to delete domain:', err);
    }
  };

  if (!workspace) return null;
  if (loading) {
    return (
      <div className="min-h-screen bg-[#161616] flex items-center justify-center">
        <div className="text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#161616] py-8 px-6" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-500">Manage your workspace and domains</p>
        </div>

        {/* Domains Section */}
        <div className="bg-[#1e1e1e] rounded-xl border border-[#2a2a2a] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#2a2a2a] flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold text-white">Custom Domains</h2>
              <p className="text-sm text-gray-500">Add domains to send email from your own address</p>
            </div>
            <button
              onClick={() => setShowAddDomain(true)}
              className="px-4 py-2 bg-[#F97316] text-white text-sm font-medium rounded-lg hover:bg-[#ea580c] transition-colors"
            >
              + Add Domain
            </button>
          </div>

          <div className="divide-y divide-[#2a2a2a]">
            {domains.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="text-5xl mb-4">🌐</div>
                <p className="text-gray-500 mb-2">No custom domains yet</p>
                <p className="text-sm text-gray-600">Add your first domain to send professional emails</p>
              </div>
            ) : (
              domains.map((domain) => (
                <div key={domain.id} className="px-6 py-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-white font-medium">{domain.domain}</span>
                        {domain.status === 'verified' ? (
                          <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded-full">Verified</span>
                        ) : domain.status === 'pending' ? (
                          <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded-full">Pending</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full">Failed</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">Added {new Date(domain.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      {domain.status !== 'verified' && (
                        <button
                          onClick={() => handleVerifyDomain(domain.id)}
                          className="px-3 py-1 text-sm text-[#F97316] border border-[#F97316]/30 rounded-lg hover:bg-[#F97316]/10 transition-colors"
                        >
                          Verify
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteDomain(domain.id)}
                        className="px-3 py-1 text-sm text-red-400 border border-red-400/30 rounded-lg hover:bg-red-400/10 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* DNS Records for pending domains */}
                  {domain.status === 'pending' && domain.dnsRecords && (
                    <div className="mt-3 bg-[#161616] rounded-lg p-4 border border-[#2a2a2a]">
                      <p className="text-sm text-gray-400 mb-3">Add these DNS records to verify your domain:</p>
                      <div className="space-y-2">
                        {domain.dnsRecords.map((record, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-sm">
                            <span className="px-2 py-1 bg-[#2a2a2a] rounded text-gray-300 font-mono">{record.type}</span>
                            <span className="text-gray-400">Name:</span>
                            <span className="text-white font-mono">{record.name}</span>
                            <span className="text-gray-400">Value:</span>
                            <span className="text-white font-mono text-xs break-all">{record.value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-3">DNS changes may take up to 48 hours to propagate</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add Domain Modal */}
        {showAddDomain && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-[#1e1e1e] rounded-xl max-w-md w-full mx-4 p-6 border border-[#2a2a2a]">
              <h3 className="text-xl font-semibold text-white mb-4">Add Custom Domain</h3>
              <form onSubmit={handleAddDomain}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Domain name</label>
                  <input
                    type="text"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="yourbusiness.com"
                    className="w-full px-4 py-2 rounded-lg border bg-[#161616] text-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/50"
                    style={{ borderColor: '#333' }}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Enter your domain without http:// or www</p>
                </div>
                {error && (
                  <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    {error}
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={adding}
                    className="flex-1 bg-[#F97316] text-white py-2 rounded-lg font-medium hover:bg-[#ea580c] transition-colors disabled:opacity-50"
                  >
                    {adding ? 'Adding...' : 'Add Domain'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddDomain(false)}
                    className="flex-1 bg-transparent border border-[#333] text-gray-400 py-2 rounded-lg font-medium hover:bg-[#2a2a2a] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}