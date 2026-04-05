'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';

export default function LandingPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) {
      router.push('/inbox');
    }
  }, [router]);

  const handleStartFree = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setLoading(true);
    // Store email for onboarding
    localStorage.setItem('onboarding_email', email);
    router.push('/signup');
    setLoading(false);
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      
      {/* Hero Section */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '60px 24px' }}>
        
        {/* Logo / Nav */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 80 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: '#F97316' }}>T4N Mail</span>
          <div style={{ display: 'flex', gap: 16 }}>
            <a href="/login" style={{ color: '#888', textDecoration: 'none', fontSize: 14 }}>Sign In</a>
          </div>
        </div>

        {/* Main Hero */}
        <div style={{ textAlign: 'center', maxWidth: 800, margin: '0 auto 80px' }}>
          <div style={{ 
            background: '#F9731620', 
            display: 'inline-block', 
            padding: '4px 12px', 
            borderRadius: 20, 
            fontSize: 12, 
            color: '#F97316',
            marginBottom: 24,
          }}>
            ⚡ AI-Powered Business Email
          </div>
          
          <h1 style={{ 
            fontSize: 'clamp(40px, 5vw, 64px)', 
            fontWeight: 800, 
            margin: '0 0 24px',
            background: 'linear-gradient(135deg, #fff 0%, #F97316 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Business Email + AI + Support Inbox
          </h1>
          
          <p style={{ fontSize: 20, color: '#888', marginBottom: 32 }}>
            Cheaper than Google Workspace. Smarter than traditional email.
          </p>

          {/* Core Value Bullets */}
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            justifyContent: 'center', 
            gap: 24, 
            marginBottom: 48,
            background: '#1a1a1a',
            padding: '20px 32px',
            borderRadius: 60,
            border: '1px solid #2a2a2a',
          }}>
            {['✅ Use your own domain', '✅ Look professional & trustworthy', '✅ AI writes replies for you', '✅ Setup takes under 2 minutes'].map((text, i) => (
              <span key={i} style={{ fontSize: 14, color: '#ddd' }}>{text}</span>
            ))}
          </div>

          {/* CTA Form */}
          <form onSubmit={handleStartFree} style={{ maxWidth: 400, margin: '0 auto' }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                style={{
                  flex: 1,
                  minWidth: 200,
                  padding: '14px 18px',
                  fontSize: 16,
                  borderRadius: 12,
                  border: '1px solid #333',
                  background: '#1a1a1a',
                  color: '#fff',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: '#F97316',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  padding: '14px 32px',
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? '...' : 'Start Free →'}
              </button>
            </div>
          </form>
          
          <p style={{ fontSize: 12, color: '#555', marginTop: 16 }}>No credit card required • 7-day free trial</p>
        </div>

        {/* Social Proof Section */}
        <div style={{ 
          background: '#1a1a1a', 
          borderRadius: 16, 
          padding: '24px 32px',
          border: '1px solid #2a2a2a',
          marginTop: 40,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>🔥 12 businesses upgraded today</p>
              <p style={{ fontSize: 12, color: '#666' }}>💸 Cheaper than Google Workspace • Cancel anytime</p>
            </div>
            <div style={{ fontSize: 13, color: '#F97316' }}>
              ⚡ Most users upgrade within 5 minutes of connecting their domain
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}