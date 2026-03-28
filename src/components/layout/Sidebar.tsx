'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '../../lib/auth';
import { cn } from '../../lib/utils';

const NAV = [
  { href: '/inbox',    label: 'Inbox',    icon: '📥' },
  { href: '/contacts', label: 'Contacts', icon: '👥' },
  { href: '/outreach', label: 'Outreach', icon: '📤' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function Sidebar({ workspaceName }: { workspaceName: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col bg-gray-900 text-white flex-shrink-0" style={{ width: 220 }}>
      {/* Logo / workspace */}
      <div className="px-4 py-4 border-b border-gray-700">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center text-xs font-bold">
            T4
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{workspaceName}</p>
            <p className="text-xs text-gray-400">T4N Mail</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              pathname.startsWith(item.href)
                ? 'bg-gray-700 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            )}
          >
            <span className="text-base leading-none">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      {/* User / logout */}
      <div className="px-3 py-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors w-full text-left"
        >
          <span className="text-base leading-none">🚪</span>
          Sign out
        </button>
      </div>
    </aside>
  );
}
