import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'T4N Mail',
  description: 'Business inbox · Cold outreach · AI assistant',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
