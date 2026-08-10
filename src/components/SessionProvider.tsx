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
import type { Player } from "@/lib/types";

type SessionValue = {
  user: User | null;
  player: Player | null;
  isAdmin: boolean;
  loading: boolean;
  refreshPlayer: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue>({
  user: null,
  player: null,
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
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setPlayer(null);
      setIsAdmin(false);
      return;
    }

    const [playerRes, adminRes] = await Promise.all([
      supabase.from("players").select("*").eq("user_id", nextUser.id).maybeSingle(),
      supabase.rpc("is_admin"),
    ]);

    setPlayer((playerRes.data as Player | null) ?? null);
    setIsAdmin(adminRes.data === true);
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

  const refreshPlayer = useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPlayer(null);
    setIsAdmin(false);
  }, []);

  const value = useMemo(
    () => ({ user, player, isAdmin, loading, refreshPlayer, signOut }),
    [user, player, isAdmin, loading, refreshPlayer, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
