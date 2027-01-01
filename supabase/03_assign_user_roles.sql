-- =============================================================================
-- WRNXT Client Portal — Assign Roles & Client Access to Supabase Auth Users
-- =============================================================================
-- First, create users in:
--   Supabase Dashboard -> Authentication -> Users -> "Add user" -> "Create new user"
--   (Check "Auto Confirm User" so they can log in immediately!)
--
-- Then replace the emails below and run the UPDATE statement(s) you need.
-- =============================================================================

-- 1. Make yourself the Agency ADMIN
UPDATE public.profiles
SET role = 'ADMIN',
    name = 'WRNXT Admin',
    job_title = 'Agency Director',
    client_id = NULL,
    is_active = true
WHERE email = 'admin@gmail.com';

-- 2. Add an EMPLOYEE (can publish updates directly to clients!)
UPDATE public.profiles
SET role = 'EMPLOYEE',
    name = 'Ananya Sharma',
    job_title = 'SEO Specialist',
    client_id = NULL,
    is_active = true
WHERE email = 'ananya@wrnxt.com';

-- 3. Activate a CLIENT A user (can ONLY see Client A's data!)
UPDATE public.profiles
SET role = 'CLIENT',
    name = 'Arjun Kapoor',
    job_title = 'Director',
    client_id = '11111111-1111-1111-1111-111111111111',
    is_active = true
WHERE email = 'director@clienta.com';

-- 4. Activate a CLIENT B user (can ONLY see Client B's data!)
UPDATE public.profiles
SET role = 'CLIENT',
    name = 'Neha Kulkarni',
    job_title = 'Founder',
    client_id = '22222222-2222-2222-2222-222222222222',
    is_active = true
WHERE email = 'owner@clientb.com';

-- Quick check: view all profiles & their assigned roles/clients
SELECT id, email, name, role, client_id, is_active FROM public.profiles ORDER BY role, email;
