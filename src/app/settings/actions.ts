"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function deleteAccount(formData: FormData) {
  const confirm = String(formData.get("confirm") ?? "");
  if (confirm !== "DELETE") {
    redirect("/settings?error=confirm");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/settings");

  // Deletes the signed-in user's own row; the database takes the id from the session.
  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    console.error("[settings] delete_own_account failed:", error.code, error.message);
    redirect("/settings?error=delete");
  }

  // The user no longer exists, so only clear the local session cookies
  // (a global sign-out would call Auth with a token for a deleted user).
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}
