import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'Community Hero',
    template: '%s | Community Hero',
  },
  description: 'Report and track civic issues in your community',
  keywords: ['civic tech', 'community', 'issue reporting', 'city', 'infrastructure'],
  openGraph: {
    title: 'Community Hero',
    description: 'Report and track civic issues in your community',
    type: 'website',
    siteName: 'Community Hero',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-gray-50 text-gray-900">
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        {children}
      </body>
    </html>
  );
}
