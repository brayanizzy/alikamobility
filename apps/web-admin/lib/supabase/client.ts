import { createBrowserClient as createBrowserClientSSR } from "@supabase/ssr";
import { SupabaseClient } from "@supabase/supabase-js";

// ── Row Types ──────────────────────────────────────────────

export interface OrganizationRow {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  settings: unknown | null;
  receipt_template: unknown | null;
  card_template: unknown | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileRow {
  id: string;
  organization_id: string | null;
  role: "super_admin" | "admin_association" | "chef_parking" | "recouvreur" | "comptable";
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaximenRow {
  id: string;
  organization_id: string;
  member_number: string;
  full_name: string;
  phone: string | null;
  photo_url: string | null;
  national_id: string | null;
  parking_id: string | null;
  status: "active" | "suspended" | "blacklisted" | "expired";
  suspension_reason: string | null;
  registered_by: string | null;
  registered_at: string;
  qr_hash: string;
  created_at: string;
  updated_at: string;
}

export interface ParkingRow {
  id: string;
  organization_id: string;
  name: string;
  location: string | null;
  quartier: string | null;
  chef_parking_id: string | null;
  capacity: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentRow {
  id: string;
  organization_id: string;
  taximen_id: string;
  payment_type_id: string | null;
  amount: number;
  paid_at: string;
  collected_by: string;
  receipt_number: string;
  method: "cash" | "mobile_money" | "bank";
  notes: string | null;
  is_synced: boolean;
  local_id: string | null;
  created_at: string;
}

export interface ReceiptRow {
  id: string;
  organization_id: string;
  payment_id: string;
  receipt_number: string;
  pdf_url: string | null;
  qr_code_data: string | null;
  generated_at: string;
}

export interface AuditLogRow {
  id: string;
  organization_id: string | null;
  user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: unknown | null;
  new_values: unknown | null;
  ip_address: string | null;
  user_agent: string | null;
  device_info: string | null;
  created_at: string;
}

export interface SyncQueueRow {
  id: string;
  organization_id: string;
  user_id: string | null;
  operation: "insert" | "update" | "delete";
  entity_type: string;
  entity_id: string | null;
  payload: unknown;
  priority: number;
  status: "pending" | "syncing" | "synced" | "failed";
  retry_count: number;
  max_retries: number;
  error_message: string | null;
  created_at: string;
  synced_at: string | null;
}

export interface PaymentTypeRow {
  id: string;
  organization_id: string;
  name: string;
  amount: number;
  frequency: "daily" | "weekly" | "monthly" | "yearly" | "once";
  is_active: boolean;
  created_at: string;
}

export interface ReceiptSequenceRow {
  id: string;
  organization_id: string;
  year: number;
  last_sequence: number;
  updated_at: string;
}

// ── Insert/Update Types (explicit, no Omit) ────────────────

export type ProfileInsert = {
  id?: string;
  organization_id?: string | null;
  role: "super_admin" | "admin_association" | "chef_parking" | "recouvreur" | "comptable";
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  is_active?: boolean;
  last_login?: string | null;
};

export type ProfileUpdate = Partial<ProfileRow>;

// ── Database Type ──────────────────────────────────────────

export type Database = {
  public: {
    Tables: {
      organizations: { Row: OrganizationRow; Insert: Omit<OrganizationRow, "id" | "created_at" | "updated_at">; Update: Partial<Omit<OrganizationRow, "id">>; Relationships: never[] };
      profiles: { Row: ProfileRow; Insert: ProfileInsert; Update: ProfileUpdate; Relationships: never[] };
      taximen: { Row: TaximenRow; Insert: Omit<TaximenRow, "id" | "created_at" | "updated_at" | "qr_hash" | "registered_at">; Update: Partial<Omit<TaximenRow, "id">>; Relationships: never[] };
      parkings: { Row: ParkingRow; Insert: Omit<ParkingRow, "id" | "created_at" | "updated_at">; Update: Partial<Omit<ParkingRow, "id">>; Relationships: never[] };
      payments: { Row: PaymentRow; Insert: Omit<PaymentRow, "id" | "created_at">; Update: Partial<Omit<PaymentRow, "id">>; Relationships: never[] };
      receipts: { Row: ReceiptRow; Insert: Omit<ReceiptRow, "id" | "generated_at">; Update: Partial<Omit<ReceiptRow, "id">>; Relationships: never[] };
      audit_logs: { Row: AuditLogRow; Insert: Omit<AuditLogRow, "id" | "created_at">; Update: Partial<Omit<AuditLogRow, "id">>; Relationships: never[] };
      sync_queue: { Row: SyncQueueRow; Insert: Omit<SyncQueueRow, "id" | "created_at">; Update: Partial<Omit<SyncQueueRow, "id">>; Relationships: never[] };
      payment_types: { Row: PaymentTypeRow; Insert: Omit<PaymentTypeRow, "id" | "created_at">; Update: Partial<Omit<PaymentTypeRow, "id">>; Relationships: never[] };
      receipt_sequences: { Row: ReceiptSequenceRow; Insert: Omit<ReceiptSequenceRow, "id" | "updated_at">; Update: Partial<Omit<ReceiptSequenceRow, "id">>; Relationships: never[] };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

// ── Client Factory ─────────────────────────────────────────

export function createBrowserClient(): SupabaseClient<Database> {
  return createBrowserClientSSR<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
