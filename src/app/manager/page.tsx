import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ManagerShell from "@/components/admin/ManagerShell";

export default async function ManagerPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/manager");

  // The proxy already checks this, but the route shouldn't depend on it.
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/table");

  return <ManagerShell email={user.email ?? "manager"} />;
}
