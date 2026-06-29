import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const VOLUNTEER_SKILLS = ['manual_labor', 'equipment', 'funding', 'expertise'] as const;

const volunteerSchema = z.object({
  issue_id: z.string().uuid('Invalid issue ID'),
  skill: z.enum(VOLUNTEER_SKILLS, { message: 'Invalid skill type' }),
  message: z.string().max(300, 'Message must be 300 characters or fewer').optional(),
});

// POST /api/volunteer — register current user as a volunteer for an issue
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

  const parsed = volunteerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Validation error' },
      { status: 422 }
    );
  }

  const { issue_id, skill, message } = parsed.data;

  // 3. Insert volunteer record
  const { error: insertError } = await supabase
    .from('volunteers')
    .insert({ issue_id, user_id: user.id, skill, message: message ?? null });

  if (insertError) {
    if (insertError.code === '23505') {
      return NextResponse.json(
        { error: 'You have already volunteered for this issue' },
        { status: 409 }
      );
    }
    console.error('[POST /api/volunteer]', insertError);
    return NextResponse.json({ error: 'Failed to register volunteer' }, { status: 500 });
  }

  // 4. Fetch current volunteer_count, then increment
  const { data: current } = await supabase
    .from('issues')
    .select('volunteer_count')
    .eq('id', issue_id)
    .single();

  const newCount = ((current?.volunteer_count as number | null) ?? 0) + 1;

  await supabase
    .from('issues')
    .update({ volunteer_count: newCount })
    .eq('id', issue_id);

  return NextResponse.json({ success: true, volunteer_count: newCount }, { status: 201 });
}

// GET /api/volunteer?issue_id=xxx — list volunteers for an issue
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

  const { data, error } = await supabase
    .from('volunteers')
    .select('id, skill, message, status, created_at, profiles ( username, avatar_url )')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[GET /api/volunteer]', error);
    return NextResponse.json({ error: 'Failed to fetch volunteers' }, { status: 500 });
  }

  return NextResponse.json({ volunteers: data ?? [] });
}
