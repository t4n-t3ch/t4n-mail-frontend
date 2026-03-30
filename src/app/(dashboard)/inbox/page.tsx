import { Suspense } from 'react';
import InboxClient from './inbox-client';

export default function InboxPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#161616', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 14 }}>Loading</div>}>
      <InboxClient />
    </Suspense>
  );
}