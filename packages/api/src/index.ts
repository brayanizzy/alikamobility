import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type {
  Organization,
  Taximen,
  Parking,
  Payment,
  Receipt,
  AuditLog,
  User,
  Profile,
  Role,
  SyncQueue,
} from "@alika/types";

// ── Database schema type for Supabase ──────────────────────

/**
 * Supabase Database types matching the actual schema from migrations.
 * Uses `any` for nested relations since TypeScript can't infer those automatically.
 */
export interface Database {
  public: {
    Tables: {
      organizations: { Row: Organization; Insert: Omit<Organization, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Organization, "id">> };
      profiles: { Row: Profile; Insert: Omit<Profile, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Profile, "id" | "organization_id">> };
      taximen: { Row: Taximen; Insert: Omit<Taximen, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Taximen, "id">> };
      parkings: { Row: Parking; Insert: Omit<Parking, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Parking, "id">> };
      payments: { Row: Payment; Insert: Omit<Payment, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Payment, "id">> };
      receipts: { Row: Receipt; Insert: Omit<Receipt, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Receipt, "id">> };
      audit_logs: { Row: AuditLog; Insert: Omit<AuditLog, "id" | "created_at" | "updated_at">; Update: Partial<Omit<AuditLog, "id">> };
      users: { Row: User; Insert: Omit<User, "id" | "created_at" | "updated_at">; Update: Partial<Omit<User, "id">> };
      roles: { Row: Role; Insert: Omit<Role, "id" | "created_at" | "updated_at">; Update: Partial<Omit<Role, "id">> };
      sync_queue: { Row: SyncQueue; Insert: Omit<SyncQueue, "id" | "created_at" | "updated_at">; Update: Partial<Omit<SyncQueue, "id">> };
    };
  };
}

export type TypedSupabaseClient = SupabaseClient<Database>;

// ── Client Factories ───────────────────────────────────────

/**
 * Create a Supabase client for browser (client-side) usage.
 * Uses the anon key — RLS policies enforce data access.
 */
export function createBrowserClient(): TypedSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  return createClient<Database>(url, anonKey);
}

/**
 * Create a Supabase client for server-side usage.
 * Accepts a custom token for authenticated server requests.
 */
export function createServerClient(
  accessToken?: string
): TypedSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  const client = createClient<Database>(url, anonKey);

  if (accessToken) {
    return createClient<Database>(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
  }

  return client;
}

/**
 * Create a Supabase client with the service role key.
 * ⚠️  Use ONLY in trusted server environments (API routes, cron jobs).
 *     This bypasses Row Level Security.
 */
export function createAdminClient(): TypedSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false },
  });
}

// ── Type-Safe Query Helpers ────────────────────────────────

/**
 * Fetch all organizations (admin only — service role).
 */
export async function getOrganizations(client: TypedSupabaseClient) {
  return client.from("organizations").select("*").order("name");
}

/**
 * Fetch active taximen for an organization.
 */
export async function getActiveTaximen(
  client: TypedSupabaseClient,
  organizationId: string
) {
  return client
    .from("taximen")
    .select("*, parkings(name)")
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("full_name");
}

/**
 * Fetch payments for an organization within a date range.
 */
export async function getPaymentsByDateRange(
  client: TypedSupabaseClient,
  organizationId: string,
  startDate: string,
  endDate: string
) {
  return client
    .from("payments")
    .select("*, taximen(full_name), parkings(name)")
    .eq("organization_id", organizationId)
    .gte("payment_date", startDate)
    .lte("payment_date", endDate)
    .order("payment_date", { ascending: false });
}

/**
 * Get today's total payments for an organization.
 */
export async function getTodayPaymentTotal(
  client: TypedSupabaseClient,
  organizationId: string
) {
  const today = new Date().toISOString().split("T")[0];
  return client
    .from("payments")
    .select("amount")
    .eq("organization_id", organizationId)
    .eq("payment_date", today);
}

/**
 * Fetch pending sync queue items for a device.
 */
export async function getPendingSyncItems(
  client: TypedSupabaseClient,
  deviceId: string
) {
  return client
    .from("sync_queue")
    .select("*")
    .eq("device_id", deviceId)
    .eq("status", "pending")
    .order("created_at", { ascending: true });
}

/**
 * Fetch audit logs for an organization.
 */
export async function getAuditLogs(
  client: TypedSupabaseClient,
  organizationId: string,
  limit = 50
) {
  return client
    .from("audit_logs")
    .select("*, users(full_name)")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(limit);
}

/**
 * Fetch roles for an organization.
 */
export async function getRoles(client: TypedSupabaseClient, organizationId: string) {
  return client
    .from("roles")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name");
}
