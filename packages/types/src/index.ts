// ============================================================
// Alika Mobility — Shared TypeScript Types
// Core domain models for the taximoto SaaS platform
// ============================================================

// ── Utility Types ──────────────────────────────────────────

/** ISO 8601 timestamp string */
export type ISODateTime = string;

/** UUID v4 string */
export type UUID = string;

/** Generic database row with Supabase conventions */
export interface BaseEntity {
  id: UUID;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

// ── Multi-Tenancy ──────────────────────────────────────────

/**
 * Organization represents a taximoto association (e.g., "Association des Taximen de Bunia").
 * Each organization is fully isolated — its own taximen, parkings, payments, users.
 */
export interface Organization extends BaseEntity {
  name: string;
  slug: string; // URL-friendly identifier
  city: string; // e.g., "Bunia"
  province: string; // e.g., "Ituri"
  country_code: string; // "CD"
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  subscription_tier: "free" | "starter" | "pro" | "enterprise";
  subscription_expires_at: ISODateTime | null;
  is_active: boolean;
  settings: OrganizationSettings;
}

export interface OrganizationSettings {
  currency: string; // "CDF" or "USD"
  language: "fr" | "en" | "sw";
  daily_fee_amount: number;
  receipt_prefix: string; // e.g., "ALIKA"
  timezone: string; // "Africa/Lubumbashi"
}

// ── Taximen ────────────────────────────────────────────────

/**
 * A registered taximen within an organization.
 */
export interface Taximen extends BaseEntity {
  organization_id: UUID;
  full_name: string;
  phone: string;
  id_number: string | null; // National ID / permit number
  license_plate: string | null;
  vehicle_type: "moto" | "taxi" | "tricycle";
  photo_url: string | null;
  is_active: boolean;
  joined_at: ISODateTime;
  parking_id: UUID | null;
  notes: string | null;
}

// ── Parking ────────────────────────────────────────────────

/**
 * A parking station / depot managed by an organization.
 */
export interface Parking extends BaseEntity {
  organization_id: UUID;
  name: string;
  address: string | null;
  city: string;
  coordinates: { lat: number; lng: number } | null;
  manager_name: string | null;
  manager_phone: string | null;
  capacity: number | null;
  is_active: boolean;
}

// ── Payments ───────────────────────────────────────────────

/**
 * A daily fee payment made by a taximen.
 */
export interface Payment extends BaseEntity {
  organization_id: UUID;
  taximen_id: UUID;
  parking_id: UUID | null;
  amount: number;
  currency: "CDF" | "USD";
  payment_date: ISODateTime; // The date this payment covers
  payment_method: "cash" | "mobile_money" | "bank_transfer";
  recorded_by: UUID; // user_id of the collector
  notes: string | null;
  is_synced: boolean;
}

// ── Receipts ───────────────────────────────────────────────

/**
 * A receipt issued for a payment.
 */
export interface Receipt extends BaseEntity {
  organization_id: UUID;
  payment_id: UUID;
  receipt_number: string; // e.g., "ALIKA-2025-00042"
  taximen_id: UUID;
  amount: number;
  currency: "CDF" | "USD";
  issued_at: ISODateTime;
  issued_by: UUID; // user_id
  pdf_url: string | null;
}

// ── Users & Roles ──────────────────────────────────────────

export interface User extends BaseEntity {
  organization_id: UUID;
  email: string;
  phone: string | null;
  full_name: string;
  avatar_url: string | null;
  is_active: boolean;
  last_sign_in_at: ISODateTime | null;
  supabase_uid: UUID; // links to Supabase Auth users table
}

/**
 * Profile extends Supabase auth.users with app-level identity.
 * Maps to the `profiles` table in Supabase.
 */
export interface Profile extends BaseEntity {
  id: UUID; // same as auth.users.id
  organization_id: UUID | null;
  role: "super_admin" | "admin_association" | "chef_parking" | "recouvreur" | "comptable";
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  last_login: ISODateTime | null;
}

export interface Role extends BaseEntity {
  organization_id: UUID;
  name: string; // "admin", "collector", "manager", "viewer"
  description: string | null;
  permissions: Permission[];
  is_system: boolean; // true for built-in roles
}

export type Permission =
  | "taximen:read"
  | "taximen:write"
  | "taximen:delete"
  | "payment:read"
  | "payment:write"
  | "payment:delete"
  | "receipt:read"
  | "receipt:write"
  | "parking:read"
  | "parking:write"
  | "user:read"
  | "user:write"
  | "organization:read"
  | "organization:write"
  | "audit:read"
  | "report:read";

export interface UserRole extends BaseEntity {
  user_id: UUID;
  role_id: UUID;
}

// ── Audit Log ──────────────────────────────────────────────

/**
 * Immutable audit trail for compliance.
 */
export interface AuditLog extends BaseEntity {
  organization_id: UUID;
  user_id: UUID | null;
  action: string; // e.g., "payment.created", "taximen.updated"
  entity_type: string; // e.g., "payment", "taximen"
  entity_id: UUID | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
}

// ── Offline Sync ───────────────────────────────────────────

export type SyncStatus = "pending" | "syncing" | "synced" | "failed" | "conflict";

export interface SyncQueue extends BaseEntity {
  organization_id: UUID;
  user_id: UUID;
  table_name: string; // Supabase table name
  operation: "insert" | "update" | "delete";
  payload: Record<string, unknown>;
  status: SyncStatus;
  retry_count: number;
  last_error: string | null;
  synced_at: ISODateTime | null;
  device_id: string; // unique device identifier for mobile
}
