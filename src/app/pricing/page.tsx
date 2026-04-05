'use client';

import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';

const PLANS = [
  {
    name: 'Free',
    price: '£0',
    period: 'forever',
    description: 'Try it out, not for business',
    features: [
      '✓ 1 @t4nmail inbox',
      '✓ Limited AI assistant',
      '✓ Basic email UI',
      '✗ Custom domain',
      '✗ T4N signature on AI emails',
    ],
    cta: 'Current Plan',
    highlighted: false,
    tier: 'free',
  },
  {
    name: 'Starter',
    price: '£6',
    period: 'month',
    description: 'Kill Google Workspace entry pricing',
    features: [
      '✓ Custom domain email',
      '✓ 1-2 inboxes',
      '✓ AI assistant (limited but useful)',
      '✓ Basic automation',
      '✓ Remove T4N branding',
    ],
    cta: 'Upgrade to Starter',
    highlighted: false,
    tier: 'starter',
  },
  {
    name: 'Pro',
    price: '£12',
    period: 'month',
    description: 'Main money tier — sweet spot',
    features: [
      '✓ 3-5 inboxes',
      '✓ Shared inbox (support@, sales@)',
      '✓ Full AI assistant',
      '✓ Automation rules + tagging',
      '✓ Basic analytics',
    ],
    cta: 'Upgrade to Pro',
    highlighted: true,
    tier: 'pro',
  },
  {
    name: 'Growth',
    price: '£25',
    period: 'month',
    description: 'Power users / small teams scaling',
    features: [
      '✓ 5-10 inboxes',
      '✓ Advanced automation',
      '✓ Outreach tool (cold email)',
      '✓ Higher AI limits',
      '✓ Priority performance',
    ],
    cta: 'Upgrade to Growth',
    highlighted: false,
    tier: 'growth',
  },
];

export default function PricingPage() {
  const router = useRouter();

  const handleUpgrade = (plan: string) => {
    const authenticated = isAuthenticated();
    
    if (!authenticated) {
      localStorage.setItem('selected_plan', plan);
      router.push('/signup');
      return;
    }
    
    router.push(`/checkout?plan=${plan}`);
  };

  return (
    <div className="min-h-screen bg-[#161616] py-16 px-6" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-3 text-white">Simple, transparent pricing</h1>
          <p className="text-base text-gray-500">Better value than traditional providers. Cancel anytime.</p>
          <div className="mt-4 text-sm text-[#F97316]">🔥 12 businesses upgraded today</div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 relative ${
                plan.highlighted 
                  ? 'bg-[#1e1e1e] border-2 border-[#F97316] shadow-lg shadow-[#F97316]/10' 
                  : 'bg-[#1a1a1a] border border-[#2a2a2a]'
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#F97316] text-white text-xs font-semibold px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
              )}
              
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold text-white mb-1">{plan.name}</h2>
                <p className="text-xs text-gray-500">{plan.description}</p>
              </div>
              
              <div className="text-center mb-4">
                <span className="text-3xl font-bold text-[#F97316]">{plan.price}</span>
                <span className="text-sm text-gray-500">/{plan.period}</span>
              </div>
              
              <div className="space-y-2 mb-6">
                {plan.features.map((feature, i) => (
                  <div key={i} className="text-sm text-gray-400">{feature}</div>
                ))}
              </div>
              
              <button
                onClick={() => handleUpgrade(plan.tier)}
                disabled={plan.tier === 'free'}
                className={`w-full rounded-xl py-2.5 font-semibold transition-all ${
                  plan.highlighted 
                    ? 'bg-[#F97316] text-white hover:bg-[#ea580c] shadow-md' 
                    : plan.tier === 'free'
                    ? 'bg-[#2a2a2a] text-gray-500 cursor-default'
                    : 'bg-[#2a2a2a] text-white hover:bg-[#353535]'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-[#1a1a1a] rounded-xl p-6 border border-[#2a2a2a] max-w-2xl mx-auto">
          <h3 className="text-sm font-semibold text-white text-center mb-3">📊 What our users choose</h3>
          <div className="flex justify-around text-center">
            <div>
              <div className="text-2xl font-bold text-[#F97316]">50-60%</div>
              <div className="text-xs text-gray-500">Starter</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#F97316]">30-40%</div>
              <div className="text-xs text-gray-500">Pro</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#F97316]">10-20%</div>
              <div className="text-xs text-gray-500">Growth</div>
            </div>
          </div>
          <p className="text-center text-xs text-gray-600 mt-3">Average revenue per user: £9-£12</p>
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>💸 Better value than other providers • Cancel anytime • No contracts</p>
          <p className="mt-2 text-xs text-gray-700">Free → Starter (unlock domain) → Pro (team + AI) → Growth (scale + outreach)</p>
        </div>
      </div>
    </div>
  );
}