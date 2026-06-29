import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { z } from 'zod';
import type { Database } from '@/types/database';

const getIssuesSchema = z.object({
  category: z.string().optional().nullable(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional().nullable(),
  status: z.enum(['open', 'in_progress', 'resolved']).default('open'),
  limit: z.coerce.number().min(1).max(50).default(20),
  offset: z.coerce.number().min(0).default(0),
});

// GET /api/issues
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  
  const rawParams = {
    category: searchParams.get('category') || undefined,
    severity: searchParams.get('severity') || undefined,
    status: searchParams.get('status') || undefined,
    limit: searchParams.get('limit') || undefined,
    offset: searchParams.get('offset') || undefined,
  };

  const parsed = getIssuesSchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { category, severity, status, limit, offset } = parsed.data;

  // Create Supabase server client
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

  let query = supabase
    .from('issues')
    .select(
      `id, user_id, title, description, category, severity, status,
       lat, lng, address, image_url, ai_analysis, upvotes, created_at, updated_at,
       profiles ( username, avatar_url )`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (category) query = query.eq('category', category);
  if (severity) query = query.eq('severity', severity);
  if (status) query = query.eq('status', status);

  const { data, error, count } = await query;

  if (error) {
    console.error('[GET /api/issues]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const issues = data ?? [];
  const total = count ?? 0;
  const hasMore = offset + issues.length < total;

  return NextResponse.json({
    issues,
    total,
    hasMore,
  });
}
