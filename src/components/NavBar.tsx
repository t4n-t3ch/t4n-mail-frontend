'use client';

import { useRouter, usePathname } from 'next/navigation';
import { isAuthenticated, clearAuth } from '@/lib/auth';

export default function NavBar() {
  const router = useRouter();
  const pathname = usePathname();
  const authenticated = isAuthenticated();

  // Don't show navbar on landing page or auth pages
  if (pathname === '/' || pathname === '/login' || pathname === '/signup' || pathname === '/pricing') {
    return null;
  }

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  const navItems = [
    { name: 'Inbox', path: '/inbox' },
    { name: 'Outreach', path: '/outreach' },
    { name: 'Settings', path: '/settings' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 bg-[#0f0f0f] border-b border-[#222] z-40">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div
            onClick={() => router.push('/inbox')}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F97316] to-[#ea580c] flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-sm">T4</span>
            </div>
            <div>
              <span className="text-white font-semibold text-base">T4N Mail</span>
              <span className="text-[#F97316] text-xs ml-1">●</span>
            </div>
          </div>

          {/* Navigation Links - Centered */}
          <div className="hidden md:flex items-center gap-1 bg-[#1a1a1a] rounded-xl p-1">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => router.push(item.path)}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${pathname.startsWith(item.path)
                    ? 'bg-[#F97316] text-white shadow-sm'
                    : 'text-gray-400 hover:text-white hover:bg-[#252525]'
                  }
                `}
              >
                {item.name}
              </button>
            ))}
          </div>

          {/* Mobile menu button - for responsiveness */}
          <div className="md:hidden flex items-center">
            <button className="text-gray-400 hover:text-white p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/pricing')}
              className="hidden sm:block px-4 py-1.5 text-sm font-medium text-[#F97316] border border-[#F97316]/30 rounded-lg hover:bg-[#F97316]/10 transition-all duration-200"
            >
              Upgrade
            </button>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-400 hover:text-white transition-colors duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}