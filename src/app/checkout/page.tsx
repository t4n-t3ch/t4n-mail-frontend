'use client';

import { Suspense } from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { isAuthenticated, getToken } from '@/lib/auth';
import { api } from '@/lib/api';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sessionId = searchParams.get('session_id');
  const plan = searchParams.get('plan') || 'starter';

  useEffect(() => {
    const checkAuth = async () => {
      const authenticated = isAuthenticated();
      
      if (!authenticated) {
        localStorage.setItem('selected_plan', plan);
        router.push('/signup?redirect=checkout');
        return;
      }

      if (sessionId) {
        router.push('/settings?checkout=success');
        return;
      }

      await createCheckoutSession();
    };

    checkAuth();
  }, []);

  const createCheckoutSession = async () => {
    try {
      const workspace = JSON.parse(localStorage.getItem('t4n_workspace') || '{}');
      
      const response = await api.post<{ sessionId: string; url: string }>(
        `/api/workspaces/${workspace.id}/billing/create-checkout`,
        {
          plan: plan,
          successUrl: `${window.location.origin}/checkout?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/pricing`,
          trial: true,
        }
      );

      window.location.href = response.url;
    } catch (err) {
      console.error('Checkout error:', err);
      setError('Unable to start checkout. Please try again.');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#161616] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F97316] mx-auto mb-4"></div>
          <p className="text-gray-500">Redirecting to secure checkout...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#161616] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-white mb-2">Checkout Error</h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={() => router.push('/pricing')}
            className="px-6 py-2 bg-[#F97316] text-white rounded-lg hover:bg-[#ea580c]"
          >
            Back to Pricing
          </button>
        </div>
      </div>
    );
  }

  return null;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#161616] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F97316] mx-auto mb-4"></div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}