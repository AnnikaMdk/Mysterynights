import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ManagerBoard from "@/components/ManagerBoard";

export default async function ManagerPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The middleware already redirects, but a server-side check keeps this
  // route honest if the matcher ever changes.
  if (!user) redirect("/manager/login");

  return <ManagerBoard email={user.email ?? "manager"} />;
}
