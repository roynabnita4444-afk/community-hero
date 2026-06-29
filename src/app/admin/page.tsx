import type { Metadata } from 'next';
import { ShieldAlert } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import AdminDashboard from '@/components/AdminDashboard';
import type { IssueWithProfile } from '@/types';

export const metadata: Metadata = {
  title: 'Admin Panel — Community Hero',
  description: 'Manage community concerns and track civic issue statuses.',
};

export const revalidate = 0; // Disable static caching so it is always fresh

export default async function AdminPage() {
  const supabase = await createClient();

  // Fetch all issues in the system, joined with profiles
  const { data: issues, error } = await supabase
    .from('issues')
    .select(`
      id, user_id, title, description, category, severity, status,
      lat, lng, address, image_url, ai_analysis, upvotes, created_at, updated_at,
      profiles ( username, avatar_url )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[AdminPage fetch error]', error);
  }

  const issueList = (issues || []) as unknown as IssueWithProfile[];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600 border border-red-100 shadow-sm shrink-0">
          <ShieldAlert className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Admin Management Panel</h1>
          <p className="text-gray-500 text-sm mt-1">
            Official dashboard for government representatives and moderators to address civic reports.
          </p>
        </div>
      </div>

      {/* Interactive Admin Dashboard */}
      <AdminDashboard initialIssues={issueList} />
    </div>
  );
}
