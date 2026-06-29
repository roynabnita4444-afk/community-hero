import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AdminIssueDetail from '@/components/AdminIssueDetail';
import type { IssueWithProfile, CommentWithProfile } from '@/types';

interface AdminIssueDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: AdminIssueDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Manage Issue #${id.slice(0, 8)} — Admin Panel`,
    description: 'Update status and post official response to civic issue.',
  };
}

export const revalidate = 0; // Fresh details on load

export default async function AdminIssueDetailPage({ params }: AdminIssueDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Fetch issue details with profiles joined
  const { data: issue, error: issueError } = await supabase
    .from('issues')
    .select(`
      id, user_id, title, description, category, severity, status,
      lat, lng, address, image_url, ai_analysis, upvotes, created_at, updated_at,
      profiles ( username, avatar_url )
    `)
    .eq('id', id)
    .maybeSingle();

  if (issueError || !issue) {
    notFound();
  }

  // 2. Fetch comments with profiles joined
  const { data: comments, error: commentsError } = await supabase
    .from('comments')
    .select(`
      id, issue_id, user_id, content, created_at,
      profiles ( username, avatar_url )
    `)
    .eq('issue_id', id)
    .order('created_at', { ascending: true });

  if (commentsError) {
    console.error('[AdminIssueDetailPage comments fetch error]', commentsError);
  }

  const issueData = issue as unknown as IssueWithProfile;
  const commentsList = (comments || []) as unknown as CommentWithProfile[];

  return <AdminIssueDetail issue={issueData} comments={commentsList} />;
}
