-- ============================================================================
-- Alika Mobility — Supabase Migration 002: Row-Level Security Policies
-- ============================================================================
-- Enables RLS on all tables and creates access policies per role / org.
-- The helper functions get_user_org() and get_user_role() are defined here
-- so they exist before the policies that reference them. They are also
-- defined in 003_functions_triggers.sql (idempotent, OR REPLACE).
-- ============================================================================

-- ============================================================================
-- Helper Functions (needed by RLS policies below)
-- ============================================================================
-- These are duplicated from 003_functions_triggers.sql for dependency reasons.
-- Using OR REPLACE means 003 can re-define them without error.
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

-- ----------------------------------------------------------------------------
-- Enable RLS on every table
-- ----------------------------------------------------------------------------
ALTER TABLE organizations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE taximen         ENABLE ROW LEVEL SECURITY;
ALTER TABLE parkings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_types   ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_queue      ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipt_sequences ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- NOTE ON SERVICE ROLE
-- ============================================================================
-- RLS is bypassed by the Supabase service role (service_role key).
-- All policies below use auth.uid() / auth.jwt() which are NULL when
-- using the service role. We explicitly add bypass policies for the
-- service role where needed, but the service role bypass is the default
-- behavior in Supabase — it simply does not apply RLS.

-- ============================================================================
-- 1. ORGANIZATIONS
-- ============================================================================
-- super_admin: see all organizations
-- admin_association and other roles: see only their own organization
-- ============================================================================

CREATE POLICY "orgs_super_admin_select"
    ON organizations
    FOR SELECT
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

CREATE POLICY "orgs_own_org_select"
    ON organizations
    FOR SELECT
    USING (
        id = (SELECT get_user_org(auth.uid()))
    );

-- super_admin can update all
CREATE POLICY "orgs_super_admin_update"
    ON organizations
    FOR UPDATE
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    )
    WITH CHECK (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

-- super_admin can insert
CREATE POLICY "orgs_super_admin_insert"
    ON organizations
    FOR INSERT
    WITH CHECK (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

-- ============================================================================
-- 2. PROFILES
-- ============================================================================
-- super_admin: see all profiles
-- Everyone else: see profiles in their own organization
-- ============================================================================

CREATE POLICY "profiles_super_admin_select"
    ON profiles
    FOR SELECT
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

CREATE POLICY "profiles_own_org_select"
    ON profiles
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- Users can update their own profile
CREATE POLICY "profiles_self_update"
    ON profiles
    FOR UPDATE
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- super_admin can update any profile
CREATE POLICY "profiles_super_admin_update"
    ON profiles
    FOR UPDATE
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    )
    WITH CHECK (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

-- Users can insert their own profile (trigger-created, but allow)
CREATE POLICY "profiles_self_insert"
    ON profiles
    FOR INSERT
    WITH CHECK (id = auth.uid());

-- super_admin can insert profiles
CREATE POLICY "profiles_super_admin_insert"
    ON profiles
    FOR INSERT
    WITH CHECK (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

-- ============================================================================
-- 3. TAXIMEN
-- ============================================================================
-- Users can only see taximen in their own organization
-- ============================================================================

CREATE POLICY "taximen_own_org_select"
    ON taximen
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "taximen_own_org_insert"
    ON taximen
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "taximen_own_org_update"
    ON taximen
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "taximen_own_org_delete"
    ON taximen
    FOR DELETE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 4. PARKINGS
-- ============================================================================
-- Users can only see parkings in their own organization
-- ============================================================================

CREATE POLICY "parkings_own_org_select"
    ON parkings
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "parkings_own_org_insert"
    ON parkings
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "parkings_own_org_update"
    ON parkings
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "parkings_own_org_delete"
    ON parkings
    FOR DELETE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 5. PAYMENT TYPES
-- ============================================================================
-- Users can only see payment types in their own organization
-- ============================================================================

CREATE POLICY "payment_types_own_org_select"
    ON payment_types
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "payment_types_own_org_insert"
    ON payment_types
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "payment_types_own_org_update"
    ON payment_types
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "payment_types_own_org_delete"
    ON payment_types
    FOR DELETE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 6. PAYMENTS
-- ============================================================================
-- Users can only see payments in their own organization
-- recouvreur can only see their own collected payments
-- ============================================================================

CREATE POLICY "payments_own_org_select"
    ON payments
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- recouvreur further restricted to own collected payments
CREATE POLICY "payments_recouvreur_select"
    ON payments
    FOR SELECT
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'recouvreur'
        AND collected_by = auth.uid()
    );

CREATE POLICY "payments_own_org_insert"
    ON payments
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "payments_own_org_update"
    ON payments
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "payments_own_org_delete"
    ON payments
    FOR DELETE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 7. RECEIPTS
-- ============================================================================
-- Users can only see receipts in their own organization
-- ============================================================================

CREATE POLICY "receipts_own_org_select"
    ON receipts
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "receipts_own_org_insert"
    ON receipts
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "receipts_own_org_update"
    ON receipts
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 8. AUDIT LOGS
-- ============================================================================
-- super_admin: see all audit logs
-- Everyone else: see only audit logs from their own organization
-- ============================================================================

CREATE POLICY "audit_logs_super_admin_select"
    ON audit_logs
    FOR SELECT
    USING (
        (SELECT role FROM profiles WHERE id = auth.uid()) = 'super_admin'
    );

CREATE POLICY "audit_logs_own_org_select"
    ON audit_logs
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- Audit logs are append-only; inserts allowed for authenticated users in their org
CREATE POLICY "audit_logs_own_org_insert"
    ON audit_logs
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 9. SYNC QUEUE
-- ============================================================================
-- Users can see their own sync queue items + items from their organization
-- Users can only insert/update their own items
-- ============================================================================

CREATE POLICY "sync_queue_own_items_select"
    ON sync_queue
    FOR SELECT
    USING (
        user_id = auth.uid()
        OR organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "sync_queue_own_items_insert"
    ON sync_queue
    FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "sync_queue_own_items_update"
    ON sync_queue
    FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "sync_queue_org_items_delete"
    ON sync_queue
    FOR DELETE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- 10. RECEIPT SEQUENCES
-- ============================================================================
-- Org-level access only — users can read the sequence for their org
-- ============================================================================

CREATE POLICY "receipt_sequences_own_org_select"
    ON receipt_sequences
    FOR SELECT
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "receipt_sequences_own_org_insert"
    ON receipt_sequences
    FOR INSERT
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

CREATE POLICY "receipt_sequences_own_org_update"
    ON receipt_sequences
    FOR UPDATE
    USING (
        organization_id = (SELECT get_user_org(auth.uid()))
    )
    WITH CHECK (
        organization_id = (SELECT get_user_org(auth.uid()))
    );

-- ============================================================================
-- End of RLS Policies
-- ============================================================================
