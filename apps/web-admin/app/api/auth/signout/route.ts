import { createServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * POST /api/auth/signout — Signs out the user and redirects to login.
 */
export async function POST(request: Request) {
  const supabase = await createServerClient();
  await supabase.auth.signOut();

  const baseUrl = new URL(request.url).origin;
  return NextResponse.redirect(new URL("/login", baseUrl));
}
