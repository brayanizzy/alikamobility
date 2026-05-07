-- ============================================================================
-- Alika Mobility — Supabase Migration 004: Seed Data
-- ============================================================================
-- Inserts sample data for the default organization "Association des
-- Taximen de Bunia". All inserts use IF NOT EXISTS guards where possible
-- to maintain idempotency.
--
-- ⚠️  NOTE: The first super_admin user must be created MANUALLY via the
--     Supabase Dashboard (Authentication → Users → Add User) or via the
--     Supabase Admin API. After creating the auth user, update their
--     profile row to set:
--       - organization_id = (id of "bunia" org)
--       - role = 'super_admin'
-- ============================================================================

-- ============================================================================
-- 1. Default Organization
-- ============================================================================

INSERT INTO organizations (id, name, slug, address, phone, email, primary_color, secondary_color)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Association des Taximen de Bunia',
    'bunia',
    'Centre-ville, Bunia, Ituri, RDC',
    '+243 000 000 000',
    'contact@alikamobility.cd',
    '#1E5B8F',
    '#F2C300'
) ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    address = EXCLUDED.address;

-- Note: receipt_sequences is auto-created on first payment by next_receipt_number().
-- No seed data needed here.

-- ============================================================================
-- 2. Payment Types
-- ============================================================================

-- Use a CTE to reference the organization by slug
WITH org AS (
    SELECT id FROM organizations WHERE slug = 'bunia'
)
INSERT INTO payment_types (organization_id, name, amount, frequency)
SELECT
    org.id,
    pt.name,
    pt.amount,
    pt.frequency
FROM org
CROSS JOIN (VALUES
    ('Cotisation journalière', 500, 'daily'),
    ('Renouvellement mensuel', 15000, 'monthly'),
    ('Amende', 5000, 'once')
) AS pt(name, amount, frequency)
WHERE NOT EXISTS (
    SELECT 1 FROM payment_types
    WHERE payment_types.organization_id = org.id
    AND payment_types.name = pt.name
);

-- ============================================================================
-- 3. Sample Parkings
-- ============================================================================

WITH org AS (
    SELECT id FROM organizations WHERE slug = 'bunia'
)
INSERT INTO parkings (id, organization_id, name, location, quartier, capacity)
SELECT
    p.id,
    org.id,
    p.name,
    p.location,
    p.quartier,
    p.capacity
FROM org
CROSS JOIN (VALUES
    ('b0000000-0000-0000-0000-000000000001', 'Parking Central Bunia', 'Centre-ville, Bunia', 'Quartier Centre', 50),
    ('b0000000-0000-0000-0000-000000000002', 'Parking Marché', 'Près du Marché Central, Bunia', 'Quartier Marché', 30),
    ('b0000000-0000-0000-0000-000000000003', 'Parking Gare Routière', 'Gare Routière, Bunia', 'Quartier Gare', 40)
) AS p(id, name, location, quartier, capacity)
WHERE NOT EXISTS (
    SELECT 1 FROM parkings WHERE parkings.id = p.id
);

-- ============================================================================
-- 4. Sample Taximen (5 members with realistic Congolese names)
-- ============================================================================

WITH org AS (
    SELECT id FROM organizations WHERE slug = 'bunia'
)
INSERT INTO taximen (id, organization_id, member_number, full_name, phone, parking_id, status, qr_hash)
SELECT
    t.id,
    org.id,
    t.member_number,
    t.full_name,
    t.phone,
    t.parking_id,
    t.status,
    encode(digest(t.id::TEXT || '-seed-' || org.id::TEXT, 'sha256'), 'hex')
FROM org
CROSS JOIN (VALUES
    ('t0000000-0000-0000-0000-000000000001', 'BUN-2026-00001', 'Jean-Paul Mbombo', '+243 812 345 678', 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('t0000000-0000-0000-0000-000000000002', 'BUN-2026-00002', 'Patrick Wamala', '+243 813 456 789', 'b0000000-0000-0000-0000-000000000001', 'active'),
    ('t0000000-0000-0000-0000-000000000003', 'BUN-2026-00003', 'Sarah Bahati', '+243 814 567 890', 'b0000000-0000-0000-0000-000000000002', 'active'),
    ('t0000000-0000-0000-0000-000000000004', 'BUN-2026-00004', 'Emmanuel Kambale', '+243 815 678 901', 'b0000000-0000-0000-0000-000000000003', 'active'),
    ('t0000000-0000-0000-0000-000000000005', 'BUN-2026-00005', 'Grace Cirhuza', '+243 816 789 012', 'b0000000-0000-0000-0000-000000000002', 'suspended')
) AS t(id, member_number, full_name, phone, parking_id, status)
WHERE NOT EXISTS (
    SELECT 1 FROM taximen WHERE taximen.id = t.id
);

-- Update suspended taximen with reason
UPDATE taximen
SET suspension_reason = 'Cotisation impayée (30 jours)'
WHERE id = 't0000000-0000-0000-0000-000000000005'
AND suspension_reason IS NULL;

-- ============================================================================
-- 5. IMPORTANT: Creating the first super_admin
-- ============================================================================
-- The first super_admin account CANNOT be created via this migration
-- because it requires a Supabase auth.users entry. Follow these steps:
--
-- STEP 1 — Create the auth user:
--   Go to Supabase Dashboard → Authentication → Users → "Add User"
--   Set email and password (or use a temporary password)
--   Alternatively, use the Supabase Admin API:
--     POST /admin/users
--     { "email": "admin@alikamobility.cd", "password": "temp-password-123" }
--
-- STEP 2 — Update the profile (auto-created by handle_new_user trigger):
--   Run this SQL after the user is created:
--
--   UPDATE profiles
--   SET organization_id = 'a0000000-0000-0000-0000-000000000001',
--       role = 'super_admin',
--       full_name = 'Admin Alika'
--   WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@alikamobility.cd');
--
-- STEP 3 — The super_admin can now log in and manage the platform.
--
-- ============================================================================

-- ============================================================================
-- End of Seed Data
-- ============================================================================
