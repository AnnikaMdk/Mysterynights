import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { CASE_ROUTES, PROTECTED_ROUTES, unmatchedRoutes } from "@/modules/registry";
import { FRONT_DOOR_HEADER } from "@/lib/theme";

/** Everything behind the front door. From src/modules. */
const PROTECTED = PROTECTED_ROUTES;

/** Screens that make no sense until you're on a case. From src/modules. */
const NEEDS_CASE = CASE_ROUTES;

/**
 * Refreshes the Supabase Auth cookies on every request, keeps signed-out
 * visitors out of the game, and keeps non-admins out of the authoring area.
 */
export async function proxy(request: NextRequest) {
  // The front door is in the house theme, whatever case the visitor is on,
  // and the root layout has to know that before it paints the first frame.
  // It cannot read the path itself, so it is told. Nothing else happens on
  // the front door: no sign-in check, so it costs no round trip.
  if (request.nextUrl.pathname === "/") {
    const headers = new Headers(request.headers);
    headers.set(FRONT_DOOR_HEADER, "1");
    return NextResponse.next({ request: { headers } });
  }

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
  const needsAuth = PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (needsAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  // No case picked yet — send them to choose one before the table.
  if (
    user &&
    NEEDS_CASE.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  ) {
    const { data: sessionId, error: sessionError } =
      await supabase.rpc("current_session_id");

    // A failed lookup is not proof of having no case, and the two used to be
    // indistinguishable here: any error left sessionId undefined and bounced
    // the player back to the case list. From the player's side that looks
    // like a dead button — they press OKAY on "you're on this case", land on
    // /table, and are returned to the screen they just left, with nothing
    // said. Let them through and let the page deal with it; the tables have
    // their own RLS and nothing is exposed by rendering an empty desk.
    if (sessionError) {
      console.error(
        "[mn] current_session_id() failed in the proxy, letting the request " +
          "through rather than bouncing a player who may well be on a case. " +
          "Postgres said: " +
          sessionError.message,
      );
    } else if (!sessionId) {
      const url = request.nextUrl.clone();
      url.pathname = "/storylines";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // The preview screens are admin-only for a different reason to /manager:
  // there is nothing to write there and nothing they could break. They carry
  // real case dialogue hard-coded into them — a suspect's answers, and the
  // tells that are supposed to be earned by asking — so a player who found
  // the URL would be handed the middle of the night for free.
  if (user && (pathname === "/preview" || pathname.startsWith("/preview/"))) {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin !== true) {
      const url = request.nextUrl.clone();
      url.pathname = "/table";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // The authoring area is admin-only. RLS blocks the writes regardless, but
  // there's no reason to show someone a door they can't open.
  if (user && (pathname === "/manager" || pathname.startsWith("/manager/"))) {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin !== true) {
      const url = request.nextUrl.clone();
      url.pathname = "/table";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  if (pathname === "/login" && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/table";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

// Next reads the matcher without running this file, so it has to stay
// written out. When a module adds a screen, add it here too; the check
// below names any screen that is missing.
export const config = {
  matcher: [
    "/",
    "/table/:path*",
    "/interviews/:path*",
    "/requests/:path*",
    "/scoreboard/:path*",
    "/folder/:path*",
    "/floorplan/:path*",
    "/lock/:path*",
    "/device/:path*",
    "/pinboard/:path*",
    "/map/:path*",
    "/place/:path*",
    "/accusation/:path*",
    "/timeline/:path*",
    "/profile/:path*",
    "/manager/:path*",
    "/preview/:path*",
    "/storylines/:path*",
    "/login",
  ],
};

const missing = unmatchedRoutes(config.matcher);
if (missing.length) {
  const message =
    `src/proxy.ts: the matcher does not cover ${missing.join(", ")}. ` +
    "Those screens would open without signing in.";
  // Loud while building and testing. On the live site, say so in the log
  // rather than take every screen down with it.
  if (process.env.NODE_ENV === "production") console.error(message);
  else throw new Error(message);
}
