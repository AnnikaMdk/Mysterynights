import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Where the email confirmation link lands. Exchanges the code for a session
 * cookie, then sends the player on into the game.
 *
 * The exchange needs the PKCE verifier that was written when Sign Up was
 * pressed. @supabase/ssr keeps it in a cookie, so it is there for the browser
 * that started the flow and nowhere else — open the link on a phone, or in a
 * webmail app's built-in viewer, and it cannot be found. Supabase's message
 * for that case is four lines about SSR frameworks and is no use to somebody
 * who just wants to get into the game, so it is translated below.
 */

/** Short slugs the sign-in page knows how to explain. */
function classify(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("code verifier") || m.includes("pkce")) return "wrong_browser";
  if (m.includes("expired")) return "link_expired";
  if (m.includes("already") || m.includes("used")) return "link_used";
  return message;
}
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/table";
  const authError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (authError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(authError)}`,
    );
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const response = NextResponse.redirect(`${origin}${next}`);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(classify(error.message))}`,
    );
  }

  return response;
}
