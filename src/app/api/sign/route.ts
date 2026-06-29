import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const signSchema = z.object({
  issue_id: z.string().uuid('Invalid issue ID'),
});

// POST /api/sign — add current user's signature to a petition
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // 1. Auth check
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  // 2. Parse + validate body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = signSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Validation error' },
      { status: 422 }
    );
  }

  const { issue_id } = parsed.data;

  // 3. Insert signature (UNIQUE constraint prevents double-sign)
  const { error: insertError } = await supabase
    .from('issue_signatures')
    .insert({ issue_id, user_id: user.id });

  if (insertError) {
    if (insertError.code === '23505') {
      return NextResponse.json(
        { error: 'You have already signed this petition' },
        { status: 409 }
      );
    }
    console.error('[POST /api/sign]', insertError);
    return NextResponse.json({ error: 'Failed to sign petition' }, { status: 500 });
  }

  // 4. Fetch and increment signatures count on issues
  const { data: current } = await supabase
    .from('issues')
    .select('signatures')
    .eq('id', issue_id)
    .single();

  const newCount = ((current?.signatures as number | null) ?? 0) + 1;

  await supabase
    .from('issues')
    .update({ signatures: newCount })
    .eq('id', issue_id);

  return NextResponse.json({ signed: true, signatures: newCount }, { status: 201 });
}

// GET /api/sign?issue_id=xxx — check if current user has signed
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const issueId = new URL(request.url).searchParams.get('issue_id');

  if (!issueId) {
    return NextResponse.json({ error: 'issue_id is required' }, { status: 400 });
  }

  const uuidParsed = z.string().uuid().safeParse(issueId);
  if (!uuidParsed.success) {
    return NextResponse.json({ error: 'Invalid issue_id' }, { status: 400 });
  }

  // Check auth
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ hasSigned: false });
  }

  const { data } = await supabase
    .from('issue_signatures')
    .select('id')
    .eq('issue_id', issueId)
    .eq('user_id', user.id)
    .maybeSingle();

  return NextResponse.json({ hasSigned: !!data });
}
