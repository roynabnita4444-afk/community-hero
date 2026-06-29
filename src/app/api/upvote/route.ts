import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { z } from 'zod';
import type { Database } from '@/types/database';

const upvoteInputSchema = z.object({
  issue_id: z.string().uuid('Invalid issue ID'),
});

export async function POST(req: NextRequest) {
  // Auth check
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

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: 'Unauthorized — please sign in first' },
      { status: 401 }
    );
  }

  // Parse & validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = upvoteInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { issue_id: issueId } = parsed.data;

  // Try to insert into issue_votes table
  const { error: insertError } = await supabase
    .from('issue_votes')
    .insert({ issue_id: issueId, user_id: user.id });

  let action: 'added' | 'removed';

  if (insertError) {
    // Unique key violation code in Postgres is '23505'
    if (insertError.code === '23505') {
      // User already upvoted -> Toggle OFF (delete vote and decrement counter)
      await supabase
        .from('issue_votes')
        .delete()
        .eq('issue_id', issueId)
        .eq('user_id', user.id);

      // Get current upvotes count
      const { data: currentIssue } = await supabase
        .from('issues')
        .select('upvotes')
        .eq('id', issueId)
        .single();

      const newUpvotes = Math.max(0, (currentIssue?.upvotes ?? 1) - 1);
      
      // Decrement upvotes
      await supabase
        .from('issues')
        .update({ upvotes: newUpvotes })
        .eq('id', issueId);

      action = 'removed';
    } else {
      console.error('[POST /api/upvote] Insert error:', insertError.message);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  } else {
    // Insertion succeeded -> Toggle ON (call increment RPC)
    const { error: rpcError } = await supabase.rpc('increment_issue_upvotes', {
      p_issue_id: issueId,
    });

    if (rpcError) {
      console.error('[POST /api/upvote] RPC error:', rpcError.message);
      return NextResponse.json({ error: rpcError.message }, { status: 500 });
    }

    action = 'added';
  }

  // Fetch the fresh upvotes count
  const { data: issueData, error: fetchError } = await supabase
    .from('issues')
    .select('upvotes')
    .eq('id', issueId)
    .single();

  if (fetchError) {
    console.error('[POST /api/upvote] Fetch error:', fetchError.message);
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  return NextResponse.json({
    action,
    upvotes: issueData?.upvotes ?? 0,
  });
}
