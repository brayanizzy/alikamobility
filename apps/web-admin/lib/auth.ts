import { createServerClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

/**
 * Get the authenticated user from the current session.
 * Returns null if no session exists or the session is invalid.
 *
 * Usage in Server Components:
 *   const user = await getAuthenticatedUser();
 *   if (!user) redirect("/login");
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

/**
 * Get the authenticated user with full session data.
 * Returns null if no session exists.
 */
export async function getAuthenticatedSession() {
  try {
    const supabase = await createServerClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session;
  } catch {
    return null;
  }
}

/**
 * Get the user's profile from the profiles table.
 * Requires the user to be authenticated.
 */
export async function getUserProfile() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*, organizations(*)")
    .eq("id", user.id)
    .single();

  if (error) return null;
  return data;
}
