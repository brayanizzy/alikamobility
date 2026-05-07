-- ============================================================================
-- Alika Mobility — Supabase Migration 001: Core Tables
-- ============================================================================
-- Multi-tenant SaaS platform for taximoto associations (Bunia/RDC)
-- This migration creates all core tables, constraints, and indexes.
-- Run: supabase db push  (or apply via Supabase dashboard SQL editor)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Organizations — tenant entities (associations)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    slug            TEXT UNIQUE NOT NULL CHECK (slug = lower(slug)),
    logo_url        TEXT,
    primary_color   TEXT DEFAULT '#1E5B8F',
    secondary_color TEXT DEFAULT '#F2C300',
    address         TEXT,
    phone           TEXT,
    email           TEXT,
    settings        JSONB DEFAULT '{}',
    receipt_template JSONB,
    card_template   JSONB,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE organizations IS 'Tenant organizations — taximoto associations';

-- ----------------------------------------------------------------------------
-- 2. Profiles — extends Supabase auth.users with app-level identity
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    role            TEXT NOT NULL CHECK (role IN (
        'super_admin', 'admin_association', 'chef_parking', 'recouvreur', 'comptable'
    )),
    full_name       TEXT,
    phone           TEXT,
    avatar_url      TEXT,
    is_active       BOOLEAN DEFAULT true,
    last_login      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE profiles IS 'App-level user profiles extending Supabase auth.users';

-- ----------------------------------------------------------------------------
-- 3. Parkings — physical parking locations (needed before taximen FK)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parkings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    location        TEXT,
    quartier        TEXT,
    chef_parking_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    capacity        INTEGER,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE parkings IS 'Physical parking locations managed by the association';

-- ----------------------------------------------------------------------------
-- 4. Taximen — registered taxi drivers / members
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS taximen (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id   UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    member_number     TEXT NOT NULL,
    full_name         TEXT NOT NULL,
    phone             TEXT,
    photo_url         TEXT,
    national_id       TEXT,
    parking_id        UUID REFERENCES parkings(id) ON DELETE SET NULL,
    status            TEXT DEFAULT 'active' CHECK (status IN (
        'active', 'suspended', 'blacklisted', 'expired'
    )),
    suspension_reason TEXT,
    registered_by     UUID REFERENCES profiles(id) ON DELETE SET NULL,
    registered_at     TIMESTAMPTZ DEFAULT now(),
    qr_hash           TEXT NOT NULL,
    created_at        TIMESTAMPTZ DEFAULT now(),
    updated_at        TIMESTAMPTZ DEFAULT now(),

    -- Unique member number per organization
    CONSTRAINT uq_taximen_member_number_per_org UNIQUE (organization_id, member_number)
);

COMMENT ON TABLE taximen IS 'Registered taxi drivers belonging to an organization';

-- ----------------------------------------------------------------------------
-- 5. Payment Types — configurable fee categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_types (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    amount          DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    frequency       TEXT DEFAULT 'daily' CHECK (frequency IN (
        'daily', 'weekly', 'monthly', 'yearly', 'once'
    )),
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE payment_types IS 'Configurable fee/payment categories per organization';

-- ----------------------------------------------------------------------------
-- 6. Payments — individual payment records
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    taximen_id      UUID NOT NULL REFERENCES taximen(id) ON DELETE RESTRICT,
    payment_type_id UUID REFERENCES payment_types(id) ON DELETE SET NULL,
    amount          DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    paid_at         DATE NOT NULL DEFAULT CURRENT_DATE,
    collected_by    UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    receipt_number  TEXT UNIQUE NOT NULL,
    method          TEXT DEFAULT 'cash' CHECK (method IN ('cash', 'mobile_money', 'bank')),
    notes           TEXT,
    is_synced       BOOLEAN DEFAULT false,
    local_id        TEXT,
    created_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE payments IS 'Individual payment/collection records';

-- ----------------------------------------------------------------------------
-- 7. Receipts — generated receipt metadata (1:1 with payments)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS receipts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    payment_id      UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE UNIQUE,
    receipt_number  TEXT UNIQUE NOT NULL,
    pdf_url         TEXT,
    qr_code_data    TEXT,
    generated_at    TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE receipts IS 'Generated receipt records (one per payment)';

-- ----------------------------------------------------------------------------
-- 8. Audit Logs — append-only audit trail
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    user_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action          TEXT NOT NULL,
    entity_type     TEXT,
    entity_id       UUID,
    old_values      JSONB,
    new_values      JSONB,
    ip_address      TEXT,
    user_agent      TEXT,
    device_info     TEXT,
    created_at      TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE audit_logs IS 'Append-only audit trail for all data changes';

-- ----------------------------------------------------------------------------
-- 9. Sync Queue — offline-first sync buffer
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sync_queue (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('insert', 'update', 'delete')),
    entity_type     TEXT NOT NULL,
    entity_id       UUID,
    payload         JSONB NOT NULL,
    priority        INTEGER DEFAULT 0,
    status          TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'syncing', 'synced', 'failed'
    )),
    retry_count     INTEGER DEFAULT 0,
    max_retries     INTEGER DEFAULT 5,
    error_message   TEXT,
    created_at      TIMESTAMPTZ DEFAULT now(),
    synced_at       TIMESTAMPTZ,

    -- Prevent duplicate pending operations for the same entity
    CONSTRAINT uq_sync_queue_pending UNIQUE (entity_type, entity_id, operation)
        WHERE status = 'pending'
);

COMMENT ON TABLE sync_queue IS 'Offline-first sync queue for mobile clients';

-- ----------------------------------------------------------------------------
-- 10. Receipt Sequences — gapless sequential numbering per org per year
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS receipt_sequences (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    year            INTEGER NOT NULL,
    last_sequence   INTEGER DEFAULT 0,
    updated_at      TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT uq_receipt_sequences_org UNIQUE (organization_id)
);

COMMENT ON TABLE receipt_sequences IS 'Gapless sequential receipt number counters per org per year';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- organization_id on every table (tenant isolation queries)
CREATE INDEX IF NOT EXISTS idx_profiles_organization_id       ON profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_taximen_organization_id        ON taximen(organization_id);
CREATE INDEX IF NOT EXISTS idx_parkings_organization_id       ON parkings(organization_id);
CREATE INDEX IF NOT EXISTS idx_payment_types_organization_id  ON payment_types(organization_id);
CREATE INDEX IF NOT EXISTS idx_payments_organization_id       ON payments(organization_id);
CREATE INDEX IF NOT EXISTS idx_receipts_organization_id       ON receipts(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id     ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_sync_queue_organization_id     ON sync_queue(organization_id);

-- Foreign key indexes (performance on joins and cascading deletes)
CREATE INDEX IF NOT EXISTS idx_taximen_parking_id             ON taximen(parking_id);
CREATE INDEX IF NOT EXISTS idx_taximen_registered_by          ON taximen(registered_by);
CREATE INDEX IF NOT EXISTS idx_parkings_chef_parking_id       ON parkings(chef_parking_id);
CREATE INDEX IF NOT EXISTS idx_payments_taximen_id            ON payments(taximen_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_type_id       ON payments(payment_type_id);
CREATE INDEX IF NOT EXISTS idx_payments_collected_by          ON payments(collected_by);
CREATE INDEX IF NOT EXISTS idx_receipts_payment_id            ON receipts(payment_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id             ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sync_queue_user_id             ON sync_queue(user_id);

-- Status fields
CREATE INDEX IF NOT EXISTS idx_taximen_status                 ON taximen(status);
CREATE INDEX IF NOT EXISTS idx_sync_queue_status              ON sync_queue(status);

-- receipt_number lookups
CREATE INDEX IF NOT EXISTS idx_payments_receipt_number        ON payments(receipt_number);
CREATE INDEX IF NOT EXISTS idx_receipts_receipt_number        ON receipts(receipt_number);

-- phone search on taximen
CREATE INDEX IF NOT EXISTS idx_taximen_phone                  ON taximen(phone);

-- paid_at date range queries on payments
CREATE INDEX IF NOT EXISTS idx_payments_paid_at               ON payments(paid_at);

-- Composite indexes: (organization_id, status)
CREATE INDEX IF NOT EXISTS idx_taximen_org_status             ON taximen(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_sync_queue_org_status          ON sync_queue(organization_id, status);

-- Additional useful composites
CREATE INDEX IF NOT EXISTS idx_payments_org_paid_at           ON payments(organization_id, paid_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at          ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sync_queue_created_at          ON sync_queue(created_at ASC) WHERE status = 'pending';
