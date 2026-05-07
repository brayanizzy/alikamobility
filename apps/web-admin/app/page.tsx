import { redirect } from "next/navigation";

/**
 * Root page — redirect to login (placeholder).
 * Once auth is wired up, redirect to /dashboard for authenticated users.
 */
export default function HomePage() {
  redirect("/login");
}
