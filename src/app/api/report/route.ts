import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { analyzeIssueImage, getDefaultAnalysis } from '@/lib/gemini';
import { z } from 'zod';
import { NextResponse } from 'next/server';
import type { Database } from '@/types/database';

// Service-role client — bypasses RLS, used ONLY for storage uploads
const adminSupabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export const runtime = 'nodejs';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Simple in-memory rate limiter
const rateLimits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const limit = rateLimits.get(userId);

  if (!limit || now > limit.resetAt) {
    rateLimits.set(userId, { count: 1, resetAt: now + 60 * 1000 });
    return true;
  }

  if (limit.count >= 5) {
    return false;
  }

  limit.count++;
  return true;
}

// Zod schema for metadata
const metaSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().max(500).optional(),
  description: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  // a) Create Supabase server client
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

  // b) getUser() — if no user, return 401 JSON error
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

  // c) Check rate limit — if exceeded, return 429 JSON error "Too many reports, wait a minute"
  if (!checkRateLimit(user.id)) {
    return NextResponse.json(
      { error: 'Too many reports, wait a minute' },
      { status: 429 }
    );
  }

  // d) Parse FormData — get 'image' (File) and 'meta' (string)
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'Invalid form data' },
      { status: 400 }
    );
  }

  const metaStr = formData.get('meta');
  const imageFile = formData.get('image');

  // e) Validate meta with Zod — return 400 on failure with error details
  if (typeof metaStr !== 'string') {
    return NextResponse.json(
      { error: 'Missing metadata' },
      { status: 400 }
    );
  }

  let meta: z.infer<typeof metaSchema>;
  try {
    const parsedMeta = JSON.parse(metaStr);
    const validationResult = metaSchema.safeParse(parsedMeta);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid metadata validation', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }
    meta = validationResult.data;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON format for metadata' },
      { status: 400 }
    );
  }

  // f) Validate file: exists check → mime type check → size check → each returns 400 with specific message
  if (!imageFile || !(imageFile instanceof File)) {
    return NextResponse.json(
      { error: 'Image file is required' },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME.includes(imageFile.type as any)) {
    return NextResponse.json(
      { error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' },
      { status: 400 }
    );
  }

  if (imageFile.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File size too large. Maximum size is 10 MB' },
      { status: 400 }
    );
  }

  // g) Convert file to Buffer and base64
  const arrayBuffer = await imageFile.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64 = buffer.toString('base64');

  // h) Call analyzeIssueImage — on error, use getDefaultAnalysis(meta.description)
  let aiAnalysis;
  try {
    aiAnalysis = await analyzeIssueImage(base64, imageFile.type);
  } catch (err) {
    console.warn('[POST /api/report] Gemini analysis failed, using fallback:', err);
    aiAnalysis = getDefaultAnalysis(meta.description);
  }

  // i) Upload to Supabase Storage bucket 'issue-images', path: `${user.id}/${Date.now()}.${extension}`
  const extension = imageFile.type.split('/')[1] || 'jpg';
  const filePath = `${user.id}/${Date.now()}.${extension}`;

  // Use the admin client for storage to bypass RLS (anon key lacks INSERT policy)
  const { error: uploadError } = await adminSupabase.storage
    .from('issue-images')
    .upload(filePath, buffer, {
      contentType: imageFile.type,
      upsert: false,
    });

  // j) On upload error, return 500
  if (uploadError) {
    console.error('[POST /api/report] Storage upload error:', uploadError.message);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }

  // k) Get public URL from storage
  const { data: publicData } = adminSupabase.storage
    .from('issue-images')
    .getPublicUrl(filePath);

  const imageUrl = publicData.publicUrl;

  // l) Insert into issues table with all fields including ai_analysis as jsonb
  const { data: issue, error: insertError } = await supabase
    .from('issues')
    .insert({
      user_id: user.id,
      title: aiAnalysis.title,
      description: aiAnalysis.description,
      category: aiAnalysis.category,
      severity: aiAnalysis.severity,
      status: 'open',
      lat: meta.lat,
      lng: meta.lng,
      address: meta.address || null,
      image_url: imageUrl,
      ai_analysis: aiAnalysis as any,
    })
    .select()
    .single();

  // m) On DB insert error, return 500
  if (insertError) {
    console.error('[POST /api/report] Insert error:', insertError.message);
    return NextResponse.json(
      { error: 'Failed to save issue report' },
      { status: 500 }
    );
  }

  // n) Call supabase.rpc('increment_points', { p_user_id: user.id, amount: 10 })
  const { error: rpcError } = await supabase.rpc('increment_points', {
    p_user_id: user.id,
    amount: 10,
  });

  if (rpcError) {
    console.warn('[POST /api/report] Points increment failed:', rpcError.message);
  }

  // o) Return 201 with the created issue object
  return NextResponse.json({ issue }, { status: 201 });
}
