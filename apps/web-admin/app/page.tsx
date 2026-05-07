import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";

/**
 * Root page — redirects authenticated users to dashboard,
 * and unauthenticated users to login.
 */
export default async function HomePage() {
  const user = await getAuthenticatedUser();

  if (user) {
    redirect("/dashboard");
  }

  redirect("/login");
}
