/**
 * Local Database types matching the actual Supabase schema (001_core_tables.sql).
 * These are more accurate than the shared types for direct Supabase queries.
 */

export interface DbOrganization {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  settings: Record<string, unknown> | null;
  receipt_template: Record<string, unknown> | null;
  card_template: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface DbProfile {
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

export interface DbTaximen {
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

export interface DbParking {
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

export interface DbPayment {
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

export interface DbReceipt {
  id: string;
  organization_id: string;
  payment_id: string;
  receipt_number: string;
  pdf_url: string | null;
  qr_code_data: string | null;
  generated_at: string;
}

export interface DbAuditLog {
  id: string;
  organization_id: string | null;
  user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  device_info: string | null;
  created_at: string;
}

export interface DbSyncQueue {
  id: string;
  organization_id: string;
  user_id: string | null;
  operation: "insert" | "update" | "delete";
  entity_type: string;
  entity_id: string | null;
  payload: Record<string, unknown>;
  priority: number;
  status: "pending" | "syncing" | "synced" | "failed";
  retry_count: number;
  max_retries: number;
  error_message: string | null;
  created_at: string;
  synced_at: string | null;
}

export interface DbPaymentType {
  id: string;
  organization_id: string;
  name: string;
  amount: number;
  frequency: "daily" | "weekly" | "monthly" | "yearly" | "once";
  is_active: boolean;
  created_at: string;
}

export interface DbReceiptSequence {
  id: string;
  organization_id: string;
  year: number;
  last_sequence: number;
  updated_at: string;
}

/**
 * Full Database type for Supabase typed client.
 */
export interface AlikaDatabase {
  public: {
    Tables: {
      organizations: {
        Row: DbOrganization;
        Insert: Omit<DbOrganization, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<DbOrganization, "id">>;
      };
      profiles: {
        Row: DbProfile;
        Insert: Omit<DbProfile, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<DbProfile, "id" | "organization_id">>;
      };
      taximen: {
        Row: DbTaximen;
        Insert: Omit<DbTaximen, "id" | "created_at" | "updated_at" | "qr_hash" | "registered_at">;
        Update: Partial<Omit<DbTaximen, "id">>;
      };
      parkings: {
        Row: DbParking;
        Insert: Omit<DbParking, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<DbParking, "id">>;
      };
      payments: {
        Row: DbPayment;
        Insert: Omit<DbPayment, "id" | "created_at">;
        Update: Partial<Omit<DbPayment, "id">>;
      };
      receipts: {
        Row: DbReceipt;
        Insert: Omit<DbReceipt, "id" | "generated_at">;
        Update: Partial<Omit<DbReceipt, "id">>;
      };
      audit_logs: {
        Row: DbAuditLog;
        Insert: Omit<DbAuditLog, "id" | "created_at">;
        Update: Partial<Omit<DbAuditLog, "id">>;
      };
      sync_queue: {
        Row: DbSyncQueue;
        Insert: Omit<DbSyncQueue, "id" | "created_at">;
        Update: Partial<Omit<DbSyncQueue, "id">>;
      };
      payment_types: {
        Row: DbPaymentType;
        Insert: Omit<DbPaymentType, "id" | "created_at">;
        Update: Partial<Omit<DbPaymentType, "id">>;
      };
      receipt_sequences: {
        Row: DbReceiptSequence;
        Insert: Omit<DbReceiptSequence, "id" | "updated_at">;
        Update: Partial<Omit<DbReceiptSequence, "id">>;
      };
    };
  };
}
