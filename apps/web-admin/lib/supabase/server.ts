import { createServerClient as createServerClientSSR } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SupabaseClient } from "@supabase/supabase-js";
export type {
  Database,
  OrganizationRow,
  ProfileRow,
  TaximenRow,
  ParkingRow,
  PaymentRow,
  ReceiptRow,
  AuditLogRow,
  SyncQueueRow,
  PaymentTypeRow,
  ReceiptSequenceRow,
} from "./client";
import type { Database } from "./client";

export async function createServerClient(): Promise<SupabaseClient<Database>> {
  const cookieStore = await cookies();

  return createServerClientSSR<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Component, read-only
          }
        },
      },
    }
  );
}
