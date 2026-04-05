'use client';

import { useRouter } from 'next/navigation';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  domain: string;
}

export default function PaywallModal({ isOpen, onClose, domain }: PaywallModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-[#1e1e1e] rounded-2xl max-w-md w-full mx-4 p-8 border border-[#2a2a2a] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-400 text-xl"
        >
          ✕
        </button>

        <div className="text-5xl text-center mb-4">🔒</div>

        <div className="bg-[#161616] px-4 py-2 rounded-full text-center mb-6 border border-[#2a2a2a]">
          <span className="text-sm text-[#F97316]">You've connected: {domain} ✅</span>
        </div>

        <h2 className="text-2xl font-bold text-center mb-2 text-white">Custom Domain Required</h2>
        <p className="text-sm text-gray-500 text-center mb-6">Upgrade to send from {domain}</p>

        <div className="bg-[#161616] rounded-xl p-5 mb-6 border border-[#2a2a2a]">
          <div className="flex justify-between items-center mb-4">
            <span className="text-lg font-semibold text-white">🚀 Solo Plan</span>
            <span className="text-2xl font-bold text-[#F97316]">£10<span className="text-sm text-gray-500">/month</span></span>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-400">✓ Custom domains (unlimited)</div>
            <div className="text-sm text-gray-400">✓ 5,000 emails / month</div>
            <div className="text-sm text-gray-400">✓ AI reply suggestions</div>
            <div className="text-sm text-gray-400">✓ Priority support</div>
          </div>
        </div>

        <button
          onClick={() => router.push('/pricing')}
          className="w-full bg-[#F97316] text-white border-none rounded-xl py-3.5 font-semibold cursor-pointer mb-3 transition-opacity hover:opacity-90"
        >
          Upgrade Now — £10/month
        </button>

        <button
          onClick={() => router.push('/pricing?trial=true')}
          className="w-full bg-transparent text-gray-500 border border-[#333] rounded-xl py-3 font-semibold cursor-pointer"
        >
          Start 7-day free trial
        </button>

        <div className="mt-5 text-center">
          <p className="text-xs text-[#F97316] mb-2">⚡ Most users upgrade within 5 minutes of connecting their domain</p>
          <p className="text-sm text-[#10B981]">🔥 Your domain is already connected — just activate it</p>
          <p className="text-xs text-gray-600 mt-3">Cancel anytime. No contracts.</p>
        </div>
      </div>
    </div>
  );
}