'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '../../../lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push('/inbox');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#1a1a1a' }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4" style={{ background: '#F97316' }}>
            <span className="text-white font-bold text-lg">T4</span>
          </div>
          <h1 className="text-2xl font-semibold text-white">T4N Mail</h1>
          <p className="text-sm mt-1" style={{ color: '#666' }}>Sign in to your account</p>
        </div>

        <div className="rounded-xl border p-6" style={{ background: '#212121', borderColor: '#333' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg px-4 py-3 text-sm" style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430' }}>
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#a0a0a0' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"
                className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-colors"
                style={{ background: '#1a1a1a', borderColor: '#333', color: '#fff' }}
                placeholder="you@company.com"
                onFocus={e => (e.target as HTMLElement).style.borderColor = '#F97316'}
                onBlur={e => (e.target as HTMLElement).style.borderColor = '#333'}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#a0a0a0' }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"
                className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-colors"
                style={{ background: '#1a1a1a', borderColor: '#333', color: '#fff' }}
                placeholder="••••••••"
                onFocus={e => (e.target as HTMLElement).style.borderColor = '#F97316'}
                onBlur={e => (e.target as HTMLElement).style.borderColor = '#333'}
              />
            </div>
            <button type="submit" disabled={loading}
              className="w-full text-white text-sm font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-50"
              style={{ background: '#F97316' }}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-4" style={{ color: '#555' }}>
          No account?{' '}
          <Link href="/signup" className="font-medium" style={{ color: '#F97316' }}>Create one</Link>
        </p>
      </div>
    </div>
  );
}
