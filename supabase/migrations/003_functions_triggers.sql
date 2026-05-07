-- ============================================================================
-- Alika Mobility — Supabase Migration 003: Functions & Triggers
-- ============================================================================
-- Helper functions, triggers for auto-updates, audit logging, receipt
-- numbering, QR hash generation, and new user profile creation.
-- ============================================================================

-- ============================================================================
-- 1. get_user_org(user_id) — Returns the organization_id for a given user
-- ============================================================================
-- Used by RLS policies for tenant isolation. Returns NULL if user not found.
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_org(user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT organization_id
    FROM profiles
    WHERE id = user_id
    LIMIT 1;
$$;

COMMENT ON FUNCTION get_user_org IS 'Returns the organization_id for a given user profile';

-- ============================================================================
-- 2. get_user_role(user_id) — Returns the role for a given user
-- ============================================================================
-- Used by RLS policies for role-based access decisions.
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT role
    FROM profiles
    WHERE id = user_id
    LIMIT 1;
$$;

COMMENT ON FUNCTION get_user_role IS 'Returns the role string for a given user profile';

-- ============================================================================
-- 3. next_receipt_number(org_id) — Generates ALIKA-{SLUG}-{YEAR}-{SEQ}
-- ============================================================================
-- Atomically increments the receipt sequence counter and returns the
-- formatted receipt number. Creates the sequence row if it doesn't exist.
-- ============================================================================

CREATE OR REPLACE FUNCTION next_receipt_number(org_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    org_slug TEXT;
    current_year INTEGER;
    next_seq INTEGER;
    receipt_seq TEXT;
BEGIN
    -- Get the organization slug
    SELECT slug INTO org_slug FROM organizations WHERE id = org_id;
    IF org_slug IS NULL THEN
        RAISE EXCEPTION 'Organization not found: %', org_id;
    END IF;

    current_year := EXTRACT(YEAR FROM now())::INTEGER;

    -- Atomically increment the sequence counter.
    -- On first call: inserts with last_sequence=0, DO UPDATE bumps it to 1.
    -- On subsequent calls: DO UPDATE increments the existing value.
    -- RETURNING gives us the post-update value in both cases.
    INSERT INTO receipt_sequences (organization_id, year, last_sequence)
    VALUES (org_id, current_year, 0)
    ON CONFLICT (organization_id) DO UPDATE
        SET year = EXCLUDED.year,
            last_sequence = receipt_sequences.last_sequence + 1,
            updated_at = now()
    RETURNING last_sequence INTO next_seq;

    receipt_seq := format('ALIKA-%s-%s-%s',
        upper(org_slug),
        current_year,
        lpad(next_seq::TEXT, 5, '0')
    );

    RETURN receipt_seq;
END;
$$;

COMMENT ON FUNCTION next_receipt_number IS 'Generates the next sequential receipt number for an organization';

-- ============================================================================
-- 4. generate_qr_hash(taximen_id) — Generates a secure hash for QR codes
-- ============================================================================
-- Creates a SHA-256 hash combining the taximen ID, a salt, and timestamp.
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_qr_hash(taximen_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    hash_result TEXT;
BEGIN
    hash_result := encode(
        digest(
            taximen_id::TEXT || '-' || now()::TEXT || '-' || gen_random_uuid()::TEXT,
            'sha256'
        ),
        'hex'
    );
    RETURN hash_result;
END;
$$;

COMMENT ON FUNCTION generate_qr_hash IS 'Generates a secure SHA-256 hash for QR code verification';

-- ============================================================================
-- 5. Trigger: auto-update updated_at on any row change
-- ============================================================================
-- Attaches to any table that has an updated_at column. Fires on UPDATE.
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_update_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION fn_update_timestamp IS 'Trigger function to auto-update updated_at on row change';

-- Apply to all tables with updated_at
CREATE OR REPLACE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE OR REPLACE TRIGGER trg_taximen_updated_at
    BEFORE UPDATE ON taximen
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE OR REPLACE TRIGGER trg_parkings_updated_at
    BEFORE UPDATE ON parkings
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

CREATE OR REPLACE TRIGGER trg_receipt_sequences_updated_at
    BEFORE UPDATE ON receipt_sequences
    FOR EACH ROW EXECUTE FUNCTION fn_update_timestamp();

-- ============================================================================
-- 6. Function: handle_new_user() — Creates profile when auth.user is created
-- ============================================================================
-- Triggered after INSERT on auth.users. Creates a corresponding profile row.
-- The profile will have a NULL organization_id and 'recouvreur' role by default.
-- These should be updated by an admin after creation.
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO profiles (id, full_name, phone, role, is_active)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
        COALESCE(NEW.raw_user_meta_data->>'role', 'recouvreur'),
        true
    );
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_new_user IS 'Creates a profile row when a new Supabase auth user is created';

-- ============================================================================
-- 7. Trigger: auto-create profile on auth.users insert
-- ============================================================================
-- Note: Supabase auth.users lives in the auth schema. We need to create the
-- trigger on the auth.users table. This requires appropriate permissions.
-- If this fails due to permissions, create the profile manually or use
-- Supabase Edge Functions / Database Webhooks instead.
-- ============================================================================

-- Attempt to create the trigger on auth.users (may require superuser)
DO $$
BEGIN
    -- Check if the trigger already exists to avoid duplicates on re-run
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'trg_handle_new_user'
        AND tgrelid = 'auth.users'::regclass
    ) THEN
        EXECUTE '
            CREATE TRIGGER trg_handle_new_user
                AFTER INSERT ON auth.users
                FOR EACH ROW
                EXECUTE FUNCTION handle_new_user();
        ';
    END IF;
EXCEPTION WHEN undefined_table THEN
    -- auth.users may not be visible at migration time; skip gracefully
    RAISE NOTICE 'auth.users table not accessible — skip auto-profile trigger. Create it manually or via Supabase dashboard.';
END $$;

-- ============================================================================
-- 8. Trigger: auto-generate receipt_number on payments insert
-- ============================================================================
-- If receipt_number is NULL on INSERT, generates the next sequential number.
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_payment_receipt_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.receipt_number IS NULL THEN
        NEW.receipt_number := next_receipt_number(NEW.organization_id);
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION fn_payment_receipt_number IS 'Auto-generates receipt_number on payment insert if not provided';

CREATE OR REPLACE TRIGGER trg_payment_receipt_number
    BEFORE INSERT ON payments
    FOR EACH ROW
    EXECUTE FUNCTION fn_payment_receipt_number();

-- ============================================================================
-- 9. Function: fn_audit_log() — Generic audit trigger
-- ============================================================================
-- Logs INSERT, UPDATE, and DELETE operations to the audit_logs table.
-- Captures old and new values as JSONB.
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_action TEXT;
    v_old JSONB;
    v_new JSONB;
BEGIN
    -- Determine action type
    IF (TG_OP = 'INSERT') THEN
        v_action := TG_TABLE_NAME || '_created';
        v_old := NULL;
        v_new := to_jsonb(NEW);
    ELSIF (TG_OP = 'UPDATE') THEN
        v_action := TG_TABLE_NAME || '_updated';
        v_old := to_jsonb(OLD);
        v_new := to_jsonb(NEW);
    ELSIF (TG_OP = 'DELETE') THEN
        v_action := TG_TABLE_NAME || '_deleted';
        v_old := to_jsonb(OLD);
        v_new := NULL;
    END IF;

    INSERT INTO audit_logs (
        organization_id,
        user_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values
    ) VALUES (
        COALESCE(
            CASE WHEN TG_OP = 'DELETE' THEN OLD.organization_id ELSE NEW.organization_id END,
            NULL
        ),
        auth.uid(),
        v_action,
        TG_TABLE_NAME,
        CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END,
        v_old,
        v_new
    );

    RETURN COALESCE(NEW, OLD);
END;
$$;

COMMENT ON FUNCTION fn_audit_log IS 'Generic audit trigger function — logs all changes to audit_logs';

-- Apply audit triggers to key tables (not audit_logs itself, not sync_queue)
CREATE OR REPLACE TRIGGER trg_audit_organizations
    AFTER INSERT OR UPDATE OR DELETE ON organizations
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_profiles
    AFTER INSERT OR UPDATE OR DELETE ON profiles
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_taximen
    AFTER INSERT OR UPDATE OR DELETE ON taximen
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_parkings
    AFTER INSERT OR UPDATE OR DELETE ON parkings
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_payment_types
    AFTER INSERT OR UPDATE OR DELETE ON payment_types
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_payments
    AFTER INSERT OR UPDATE OR DELETE ON payments
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_receipts
    AFTER INSERT OR UPDATE OR DELETE ON receipts
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE OR REPLACE TRIGGER trg_audit_receipt_sequences
    AFTER INSERT OR UPDATE OR DELETE ON receipt_sequences
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- ============================================================================
-- 10. Trigger: auto-generate QR hash on taximen insert
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_taximen_qr_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.qr_hash IS NULL OR NEW.qr_hash = '' THEN
        NEW.qr_hash := generate_qr_hash(NEW.id);
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION fn_taximen_qr_hash IS 'Auto-generates QR hash for new taximen records';

CREATE OR REPLACE TRIGGER trg_taximen_qr_hash
    BEFORE INSERT ON taximen
    FOR EACH ROW
    EXECUTE FUNCTION fn_taximen_qr_hash();

-- ============================================================================
-- End of Functions & Triggers
-- ============================================================================
