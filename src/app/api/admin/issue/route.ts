import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { z } from 'zod';
import type { Database } from '@/types/database';

const adminUpdateSchema = z.object({
  ids: z.array(z.string().uuid('Invalid issue ID')),
  status: z.enum(['open', 'in_progress', 'resolved']),
  response: z.string().max(2000).optional(),
});

export async function PUT(req: NextRequest) {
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
            // Ignore cookie set errors on server
          }
        },
      },
    }
  );

  // 1. Authenticate user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Authorize user (is_admin check)
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_admin) {
    return NextResponse.json({ error: 'Forbidden — Admins only' }, { status: 403 });
  }

  // 3. Parse and validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = adminUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { ids, status, response } = parsed.data;

  // 4. Perform updates on status
  const { error: updateError } = await supabase
    .from('issues')
    .update({ status })
    .in('id', ids);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  // 5. If response is provided, insert an official response comment for each issue
  if (response && response.trim()) {
    const commentsToInsert = ids.map((id) => ({
      issue_id: id,
      user_id: user.id,
      content: `📢 [OFFICIAL RESPONSE] ${response.trim()}`,
    }));

    const { error: commentError } = await supabase
      .from('comments')
      .insert(commentsToInsert);

    if (commentError) {
      console.warn('[Admin API PUT] Failed to insert official comments:', commentError.message);
    }
  }

  return NextResponse.json({ message: 'Issues updated successfully' });
}
