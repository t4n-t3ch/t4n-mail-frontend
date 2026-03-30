'use client';

import { useState } from 'react';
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(email, password, name);
      router.push('/inbox');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally { setLoading(false); }
  }

  const inputStyle = { background: '#1a1a1a', borderColor: '#333', color: '#fff' };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#1a1a1a' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4" style={{ background: '#F97316' }}>
            <span className="text-white font-bold text-lg">T4</span>
          </div>
          <h1 className="text-2xl font-semibold text-white">T4N Mail</h1>
          <p className="text-sm mt-1" style={{ color: '#666' }}>Create your account</p>
        </div>

        <div className="rounded-xl border p-6" style={{ background: '#212121', borderColor: '#333' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg px-4 py-3 text-sm" style={{ background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430' }}>
                {error}
              </div>
            )}
            {[
              { label: 'Name', value: name, onChange: setName, type: 'text', placeholder: 'Your name', autoComplete: 'name' },
              { label: 'Email', value: email, onChange: setEmail, type: 'email', placeholder: 'you@company.com', autoComplete: 'email' },
              { label: 'Password', value: password, onChange: setPassword, type: 'password', placeholder: 'Min. 8 characters', autoComplete: 'new-password' },
            ].map(field => (
              <div key={field.label}>
                <label className="block text-xs font-medium mb-1.5" style={{ color: '#a0a0a0' }}>{field.label}</label>
                <input type={field.type} value={field.value} onChange={e => field.onChange(e.target.value)}
                  required autoComplete={field.autoComplete} placeholder={field.placeholder}
                  className="w-full px-3 py-2 rounded-lg text-sm border focus:outline-none transition-colors"
                  style={inputStyle}
                  onFocus={e => (e.target as HTMLElement).style.borderColor = '#F97316'}
                  onBlur={e => (e.target as HTMLElement).style.borderColor = '#333'}
                />
              </div>
            ))}
            <button type="submit" disabled={loading}
              className="w-full text-white text-sm font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-50"
              style={{ background: '#F97316' }}
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-4" style={{ color: '#555' }}>
          Already have an account?{' '}
          <Link href="/login" className="font-medium" style={{ color: '#F97316' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
