import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { Database } from '@/types/database';

export async function proxy(req: NextRequest) {
  let res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
            res = NextResponse.next({
              request: {
                headers: req.headers,
              },
            });
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session — required to keep auth state fresh in Next.js Server Components
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const url = req.nextUrl.clone();

  // 1. Auth redirection (login/signup)
  if (session && (url.pathname.startsWith('/login') || url.pathname.startsWith('/signup'))) {
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  // 2. Protected general user routes
  if (!session && (url.pathname.startsWith('/report') || url.pathname.startsWith('/dashboard'))) {
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // 3. Admin routes protection
  if (url.pathname.startsWith('/admin')) {
    if (!session) {
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }

    // Fetch the profile is_admin flag from profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!profile || !profile.is_admin) {
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return res;
}

export default proxy;

export const config = {
  matcher: ['/report/:path*', '/dashboard/:path*', '/login', '/signup', '/admin/:path*'],
};
