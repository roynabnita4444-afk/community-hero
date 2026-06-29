import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { commentSchema } from '@/lib/validations';

// POST /api/comments — add a comment to an issue
export async function POST(req: NextRequest) {
  const supabase = await createClient();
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { issueId, content } = parsed.data;

  const { data: comment, error: insertError } = await supabase
    .from('comments')
    .insert({ issue_id: issueId, user_id: user.id, content })
    .select('id, issue_id, user_id, content, created_at, profiles(username, avatar_url)')
    .single();

  if (insertError) {
    console.error('[POST /api/comments]', insertError.message);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ comment }, { status: 201 });
}
