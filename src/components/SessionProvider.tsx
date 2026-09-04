"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { Player, Session } from "@/lib/types";
import { coerceTheme, type Theme } from "@/lib/theme";

type SessionValue = {
  user: User | null;
  player: Player | null;
  /** The case the player is currently in, if they've picked one. */
  session: Session | null;
  /**
   * The theme the current case asks for, or null when there is no case (or
   * it hasn't loaded yet). This is only half the answer — a player's own
   * field-kit override beats it. ThemeSync does the resolving.
   */
  storylineTheme: Theme | null;
  isAdmin: boolean;
  loading: boolean;
  refreshPlayer: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue>({
  user: null,
  player: null,
  session: null,
  storylineTheme: null,
  isAdmin: false,
  loading: true,
  refreshPlayer: async () => {},
  signOut: async () => {},
});

export const useSession = () => useContext(SessionContext);

/**
 * Single source of truth for "who is signed in".
 *
 * A players row is created by a database trigger on signup, so after auth
 * resolves we just read it back. isAdmin comes from the admins table via the
 * is_admin() helper, so the client can't fake it — RLS enforces it anyway.
 */
export default function SessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [storylineTheme, setStorylineTheme] = useState<Theme | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setPlayer(null);
      setSession(null);
      setStorylineTheme(null);
      setIsAdmin(false);
      return;
    }

    const [playerRes, adminRes] = await Promise.all([
      supabase.from("players").select("*").eq("user_id", nextUser.id).maybeSingle(),
      supabase.rpc("is_admin"),
    ]);

    // A failed lookup is not proof of being signed out. Blanking the profile
    // here made a transient error look exactly like a sign-out: the server
    // still had the session, but every screen said "not signed in".
    if (playerRes.error) {
      console.error("[mn] could not load profile:", playerRes.error.message);
      setIsAdmin(adminRes.data === true);
      return;
    }

    let nextPlayer = (playerRes.data as Player | null) ?? null;

    // No row at all means the signup trigger never ran for this account —
    // build one rather than leaving them stranded with no profile.
    if (!nextPlayer) {
      const { data: created, error: createError } = await supabase
        .from("players")
        .insert({
          user_id: nextUser.id,
          name: nextUser.email?.split("@")[0] ?? "Operative",
        })
        .select()
        .single();

      if (createError) {
        // 23505 means the row is already there — so the read didn't fail, it
        // was filtered to nothing. That's RLS on players, not a missing
        // profile, and it needs fixing in the database rather than here.
        if (createError.code === "23505") {
          console.error(
            "[mn] your profile exists but this account can't read it. " +
              "The players SELECT policy is missing or wrong — run " +
              "supabase/schema-v4b.sql.",
          );
        } else {
          console.error("[mn] could not create profile:", createError.message);
        }
      } else {
        nextPlayer = created as Player;
      }
    }

    setPlayer(nextPlayer);
    setIsAdmin(adminRes.data === true);

    if (nextPlayer?.current_session_id) {
      const { data } = await supabase
        .from("sessions")
        .select("*")
        .eq("id", nextPlayer.current_session_id)
        .maybeSingle();
      const nextSession = (data as Session | null) ?? null;
      setSession(nextSession);

      // A second read rather than a join: sessions is selected with "*"
      // everywhere and embedding a related row would change its shape for
      // every consumer of Session. One extra round trip, at sign-in only.
      if (nextSession) {
        const { data: story } = await supabase
          .from("storylines")
          .select("theme")
          .eq("id", nextSession.storyline_id)
          .maybeSingle();
        // An unreadable storyline is not a reason to repaint the app — hold
        // whatever we already had rather than snapping back to noir.
        if (story) setStorylineTheme(coerceTheme(story.theme));
      } else {
        setStorylineTheme(null);
      }
    } else {
      setSession(null);
      setStorylineTheme(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      await loadProfile(nextUser);
      if (active) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await loadProfile(nextUser);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  /**
   * Watch the case itself, not just who is on it.
   *
   * The session row was read once at sign-in, which was fine while its only
   * interesting column was the name. It now carries status, and the manager
   * flips that from another machine — pressing START has to reach every desk
   * in the room within a second or "everybody begins together" is a promise
   * the app cannot keep. Same for pausing at the break.
   */
  useEffect(() => {
    const id = session?.id;
    if (!id) return;

    const channel = supabase
      .channel(`session:${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          const next = payload.new as Session | null;
          if (next) setSession(next);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.id]);

  const refreshPlayer = useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPlayer(null);
    setSession(null);
    setStorylineTheme(null);
    setIsAdmin(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      player,
      session,
      storylineTheme,
      isAdmin,
      loading,
      refreshPlayer,
      signOut,
    }),
    [
      user,
      player,
      session,
      storylineTheme,
      isAdmin,
      loading,
      refreshPlayer,
      signOut,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
