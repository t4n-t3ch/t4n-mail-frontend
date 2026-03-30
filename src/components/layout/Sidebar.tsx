'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '../../lib/auth';

const NAV = [
  { href: '/inbox',    label: 'Inbox',    icon: '??' },
  { href: '/contacts', label: 'Contacts', icon: '??' },
  { href: '/outreach', label: 'Outreach', icon: '??' },
  { href: '/settings', label: 'Settings', icon: '??' },
];

export function Sidebar({ workspaceName }: { workspaceName: string }) {
  const pathname = usePathname();

  return (
    <aside style={{
      width: 220, minWidth: 220, height: '100vh',
      background: '#161616', borderRight: '1px solid #2a2a2a',
      display: 'flex', flexDirection: 'column', flexShrink: 0,
    }}>
      <div style={{ padding: '16px', borderBottom: '1px solid #2a2a2a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8, background: '#F97316',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 13, color: '#fff', flexShrink: 0,
          }}>T4</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {workspaceName}
            </div>
            <div style={{ fontSize: 11, color: '#555' }}>T4N Mail</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV.map(item => {
          const active = pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8,
              fontSize: 13, fontWeight: 500, textDecoration: 'none',
              color: active ? '#F97316' : '#888',
              background: active ? '#F9731615' : 'transparent',
              transition: 'all 0.15s',
            }}>
              <span style={{ fontSize: 15, lineHeight: 1 }}>{item.icon}</span>
              <span>{item.label}</span>
              {active && <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: '#F97316' }} />}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '8px', borderTop: '1px solid #2a2a2a' }}>
        <button onClick={logout} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 12px', borderRadius: 8, width: '100%',
          fontSize: 13, fontWeight: 500, color: '#666',
          background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}>
          <span style={{ fontSize: 15 }}>??</span>
          Sign out
        </button>
      </div>
    </aside>
  );
}
