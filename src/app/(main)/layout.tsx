import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Community Hero — Civic Issue Reporting',
  description:
    'Report, track, and resolve civic issues in your community. Built for civic heroes.',
};

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <Navbar user={user} />
      <main className="min-h-[calc(100vh-4rem)] bg-gray-50">{children}</main>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '12px',
            fontFamily: 'inherit',
            fontSize: '14px',
          },
          success: {
            iconTheme: { primary: '#1a73e8', secondary: '#fff' },
          },
        }}
      />
    </>
  );
}
