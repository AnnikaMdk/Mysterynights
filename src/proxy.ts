import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Refreshes the manager's Supabase Auth cookies on every request and gates
 * /manager behind a session. Players never hit this — they have no auth in v1.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/manager") && pathname !== "/manager/login" && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/manager/login";
    return NextResponse.redirect(url);
  }

  if (pathname === "/manager/login" && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/manager";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/manager/:path*"],
};
