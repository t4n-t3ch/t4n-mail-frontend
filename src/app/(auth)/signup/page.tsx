'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { register } from '../../../lib/auth';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Pre-fill email from landing page
  useEffect(() => {
    const storedEmail = localStorage.getItem('onboarding_email');
    if (storedEmail) {
      setEmail(storedEmail);
      localStorage.removeItem('onboarding_email');
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await register(email, password, name);
      router.push('/inbox');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#0f0f0f' }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 shadow-lg" style={{ background: 'linear-gradient(135deg, #F97316 0%, #ea580c 100%)' }}>
            <span className="text-white font-bold text-lg">T4</span>
          </div>
          <h1 className="text-2xl font-semibold text-white mb-2">Create your account</h1>
          <p className="text-sm text-gray-500">Start your 7-day free trial. No credit card required.</p>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl border p-8" style={{ background: '#1a1a1a', borderColor: '#2a2a2a' }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg px-4 py-3 text-sm" style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430' }}>
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Full name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-[#F97316]/50"
                style={{ background: '#0f0f0f', borderColor: '#333', color: '#fff' }}
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Email address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-[#F97316]/50"
                style={{ background: '#0f0f0f', borderColor: '#333', color: '#fff' }}
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-2.5 rounded-lg text-sm border transition-all focus:outline-none focus:ring-2 focus:ring-[#F97316]/50"
                style={{ background: '#0f0f0f', borderColor: '#333', color: '#fff' }}
                placeholder="••••••••"
              />
              <p className="text-xs text-gray-500 mt-1">Must be at least 6 characters</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full text-white text-sm font-semibold py-2.5 rounded-lg transition-all disabled:opacity-50 mt-2"
              style={{ background: 'linear-gradient(135deg, #F97316 0%, #ea580c 100%)' }}
            >
              {loading ? 'Creating account...' : 'Start free trial →'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-6 text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="font-medium hover:underline" style={{ color: '#F97316' }}>Sign in</Link>
        </p>

        <p className="text-center text-xs text-gray-600 mt-8">
          By signing up, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}