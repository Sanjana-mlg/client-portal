-- =============================================================================
-- WRNXT Client Portal — Manual Client Authentication & Profile Management
-- =============================================================================
-- Prerequisites:
--   1. The existing trigger `on_auth_user_created` (`public.handle_new_auth_user`)
--      already creates an inactive `CLIENT` row in `public.profiles` whenever
--      you add a user in:
--        Supabase Dashboard -> Authentication -> Users -> Add user
--   2. Do NOT run this entire file blindly. Copy and run each step in the
--      Supabase SQL Editor as needed, replacing the placeholder values.
--   3. Never overwrite ADMIN or EMPLOYEE roles or silently reassign an existing
--      client's `client_id`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- STEP 1: Verify Client Auth User & Retrieve Supabase Auth UID
-- -----------------------------------------------------------------------------
SELECT
  id AS auth_uid,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at
FROM auth.users
WHERE email = 'client@example.com';

-- -----------------------------------------------------------------------------
-- STEP 2: Retrieve Existing Client Records & Client IDs
-- -----------------------------------------------------------------------------
SELECT
  id AS client_id,
  name,
  company_code,
  status,
  contact_email
FROM public.clients
ORDER BY created_at DESC;

-- -----------------------------------------------------------------------------
-- STEP 3: Safely Assign a Client Auth UID to the Correct Profile
--         - Updates ONLY if the profile already exists with role = 'CLIENT'
--         - Refuses to overwrite ADMIN or EMPLOYEE profiles
--         - Refuses to silently reassign a profile already linked to another client_id
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_auth_uid       uuid := '00000000-0000-0000-0000-000000000000'; -- Replace with auth.users.id
  v_target_client  uuid := '11111111-1111-1111-1111-111111111111'; -- Replace with public.clients.id
  v_name           text := 'Client Contact Name';
  v_job_title      text := 'Director';
  v_existing_role  text;
  v_existing_cid   uuid;
BEGIN
  SELECT role, client_id
  INTO v_existing_role, v_existing_cid
  FROM public.profiles
  WHERE id = v_auth_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No profile found for auth_uid %. Ensure the user was created in Supabase Auth first.', v_auth_uid;
  END IF;

  IF v_existing_role <> 'CLIENT' THEN
    RAISE EXCEPTION 'Refusing to modify profile %: role is %, not CLIENT.', v_auth_uid, v_existing_role;
  END IF;

  IF v_existing_cid IS NOT NULL AND v_existing_cid <> v_target_client THEN
    RAISE EXCEPTION 'Refusing to reassign profile %: already linked to client_id %.', v_auth_uid, v_existing_cid;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.clients WHERE id = v_target_client AND status = 'ACTIVE') THEN
    RAISE EXCEPTION 'Target client_id % does not exist or is not ACTIVE.', v_target_client;
  END IF;

  UPDATE public.profiles
  SET
    client_id = v_target_client,
    name      = COALESCE(NULLIF(trim(v_name), ''), name),
    job_title = COALESCE(NULLIF(trim(v_job_title), ''), job_title),
    is_active = true
  WHERE id = v_auth_uid
    AND role = 'CLIENT'
    AND (client_id IS NULL OR client_id = v_target_client);
END;
$$;

-- -----------------------------------------------------------------------------
-- STEP 4: Safe Manual Activation / Deactivation of a Client Account
-- -----------------------------------------------------------------------------
-- Activate an already-assigned CLIENT profile:
UPDATE public.profiles
SET is_active = true
WHERE id = '00000000-0000-0000-0000-000000000000'::uuid
  AND role = 'CLIENT'
  AND client_id IS NOT NULL;

-- Deactivate a CLIENT profile (blocks portal access without deleting history):
UPDATE public.profiles
SET is_active = false
WHERE id = '00000000-0000-0000-0000-000000000000'::uuid
  AND role = 'CLIENT';

-- -----------------------------------------------------------------------------
-- STEP 5: Verify Client Authentication & Profile Relationships
-- -----------------------------------------------------------------------------
SELECT
  u.id AS auth_uid,
  u.email AS auth_email,
  u.email_confirmed_at,
  p.id AS profile_id,
  p.role,
  p.is_active,
  p.client_id,
  c.name AS client_name,
  c.company_code,
  c.status AS client_status
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.clients c ON c.id = p.client_id
WHERE p.role = 'CLIENT'
ORDER BY u.created_at DESC;
