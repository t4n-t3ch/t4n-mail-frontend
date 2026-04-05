import type { Metadata } from 'next';
import './globals.css';
import NavBar from '@/components/NavBar';

export const metadata: Metadata = {
  title: 'T4N Mail',
  description: 'Business inbox · Cold outreach · AI assistant',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#161616]">
        <NavBar />
        <main className="pt-14">
          {children}
        </main>
      </body>
    </html>
  );
}
