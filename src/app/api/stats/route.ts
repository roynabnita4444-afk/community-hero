import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

export const revalidate = 0; // Always fetch fresh stats

export async function GET(_req: NextRequest) {
  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll called from Server Component — can be ignored
          }
        },
      },
    }
  );

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Run queries in parallel
  const [
    totalIssuesResult,
    resolvedIssuesResult,
    categoriesResult,
    severitiesResult,
    leaderboardResult,
    last7DaysResult,
    last30DaysResult,
    totalMembersResult
  ] = await Promise.all([
    // 1. Total issue count
    supabase.from('issues').select('*', { count: 'exact', head: true }),
    // 2. Resolved issue count
    supabase.from('issues').select('*', { count: 'exact', head: true }).eq('status', 'resolved'),
    // 3. Issues for category grouping
    supabase.from('issues').select('category'),
    // 4. Issues for severity grouping
    supabase.from('issues').select('severity'),
    // 5. Top 10 users by points
    supabase.from('profiles').select('id, username, avatar_url, points, reports_count').order('points', { ascending: false }).limit(10),
    // 6. Issues in last 7 days count
    supabase.from('issues').select('*', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo),
    // 7. Issues in last 30 days count
    supabase.from('issues').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo),
    // 8. Total profiles (community members) count
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ]);

  // Handle query errors
  if (totalIssuesResult.error) return NextResponse.json({ error: totalIssuesResult.error.message }, { status: 500 });
  if (resolvedIssuesResult.error) return NextResponse.json({ error: resolvedIssuesResult.error.message }, { status: 500 });
  if (categoriesResult.error) return NextResponse.json({ error: categoriesResult.error.message }, { status: 500 });
  if (severitiesResult.error) return NextResponse.json({ error: severitiesResult.error.message }, { status: 500 });
  if (leaderboardResult.error) return NextResponse.json({ error: leaderboardResult.error.message }, { status: 500 });
  if (last7DaysResult.error) return NextResponse.json({ error: last7DaysResult.error.message }, { status: 500 });
  if (last30DaysResult.error) return NextResponse.json({ error: last30DaysResult.error.message }, { status: 500 });
  if (totalMembersResult.error) return NextResponse.json({ error: totalMembersResult.error.message }, { status: 500 });

  // Process category grouping
  const categories: Record<string, number> = {};
  for (const row of categoriesResult.data || []) {
    categories[row.category] = (categories[row.category] || 0) + 1;
  }

  // Process severity grouping
  const severities: Record<string, number> = {};
  for (const row of severitiesResult.data || []) {
    severities[row.severity] = (severities[row.severity] || 0) + 1;
  }

  return NextResponse.json({
    totalIssues: totalIssuesResult.count || 0,
    resolvedIssues: resolvedIssuesResult.count || 0,
    categories,
    severities,
    leaderboard: leaderboardResult.data || [],
    last7Days: last7DaysResult.count || 0,
    last30Days: last30DaysResult.count || 0,
    totalMembers: totalMembersResult.count || 0,
  });
}
