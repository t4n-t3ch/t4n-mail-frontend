'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getStoredUser, isAuthenticated } from '../../lib/auth';
import { Sidebar } from '../../components/layout/Sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState('My Workspace');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    const user = getStoredUser();
    if (user?.name) setWorkspaceName(user.name + "'s workspace");
  }, [router]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar workspaceName={workspaceName} />
      <main className="flex-1 flex overflow-hidden">
        {children}
      </main>
    </div>
  );
}
