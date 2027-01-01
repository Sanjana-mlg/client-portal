-- =============================================================================
-- WRNXT Client Portal — Full Supabase Schema, Triggers, Storage & RLS Policies
-- =============================================================================
-- How to run:
--   1. Open your Supabase Dashboard -> SQL Editor -> New Query
--   2. Paste this entire file and click "Run"
--   3. Go to Authentication -> Providers -> Email -> Disable "Allow new users to sign up"
--      (so only Admins can create accounts — prevents unauthorized sign-ups)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

-- Client Companies (Tenants)
CREATE TABLE IF NOT EXISTS public.clients (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  company_code  text NOT NULL UNIQUE,
  industry      text,
  contact_email text,
  contact_phone text,
  status        text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- User Profiles (1:1 with auth.users — stores role & tenant link)
CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text NOT NULL DEFAULT '',
  email       text NOT NULL UNIQUE,
  role        text NOT NULL DEFAULT 'CLIENT' CHECK (role IN ('ADMIN', 'EMPLOYEE', 'CLIENT')),
  job_title   text,
  client_id   uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  is_active   boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT client_requires_client_id CHECK (
    (role = 'CLIENT' AND is_active = false) OR
    (role = 'CLIENT' AND client_id IS NOT NULL) OR
    (role IN ('ADMIN', 'EMPLOYEE'))
  )
);

-- Projects (Multiple per Client, All 5 Services Supported)
CREATE TABLE IF NOT EXISTS public.projects (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id        uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name             text NOT NULL,
  service_category text NOT NULL CHECK (service_category IN (
    'SEO',
    'DIGITAL_MARKETING',
    'SOCIAL_MEDIA',
    'WEBSITE_DEVELOPMENT',
    'CUSTOM_SOFTWARE'
  )),
  description      text,
  status           text NOT NULL DEFAULT 'ONGOING' CHECK (status IN ('ONGOING', 'ON_HOLD', 'COMPLETED')),
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  start_date       date,
  target_end_date  date,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- Staff Assignments to Projects (Internal Only)
CREATE TABLE IF NOT EXISTS public.project_assignments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

-- Visual Project Timeline Milestones
CREATE TABLE IF NOT EXISTS public.milestones (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id   uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text,
  status       text NOT NULL DEFAULT 'UPCOMING' CHECK (status IN ('UPCOMING', 'IN_PROGRESS', 'COMPLETED')),
  due_date     date,
  completed_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Tasks (With Status & Completion %)
CREATE TABLE IF NOT EXISTS public.tasks (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id          uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id         uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  assignee_id        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title              text NOT NULL,
  description        text,
  status             text NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')),
  priority           text NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
  completion_percent integer NOT NULL DEFAULT 0 CHECK (completion_percent BETWEEN 0 AND 100),
  due_date           date,
  is_client_visible  boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- Daily Work Updates & Searchable Project History (Core Feature)
CREATE TABLE IF NOT EXISTS public.activity_updates (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id         uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id        uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id         uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name       text, -- fallback display name (useful for seeded/deleted users)
  title             text NOT NULL,
  description       text NOT NULL,
  service_category  text NOT NULL CHECK (service_category IN (
    'SEO', 'DIGITAL_MARKETING', 'SOCIAL_MEDIA', 'WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE'
  )),
  activity_type     text NOT NULL DEFAULT 'GENERAL' CHECK (activity_type IN (
    'BLOG_PUBLISHED', 'ON_PAGE_SEO', 'BACKLINK', 'TECHNICAL_SEO',
    'CAMPAIGN', 'CREATIVE', 'SOCIAL_POST', 'REEL', 'AD_PERFORMANCE',
    'FEATURE', 'BUG_FIX', 'TESTING', 'MILESTONE', 'RELEASE',
    'INTERNAL_NOTE', 'GENERAL'
  )),
  external_url      text,
  keywords          text,
  status            text NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'IN_PROGRESS', 'PENDING')),
  work_date         date NOT NULL DEFAULT CURRENT_DATE,
  -- Direct publishing rule: employees set true to publish straight to client,
  -- or false to keep internal discussions/pricing/delays strictly private.
  is_client_visible boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT internal_note_always_private CHECK (
    activity_type <> 'INTERNAL_NOTE' OR is_client_visible = false
  )
);

-- Deliverables (Files in Supabase Storage + Published Blog/SEO/Backlink URLs)
CREATE TABLE IF NOT EXISTS public.deliverables (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id          uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id         uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  activity_update_id uuid REFERENCES public.activity_updates(id) ON DELETE SET NULL,
  uploaded_by_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title              text NOT NULL,
  description        text,
  kind               text NOT NULL DEFAULT 'LINK' CHECK (kind IN ('FILE', 'LINK')),
  category           text NOT NULL DEFAULT 'OTHER' CHECK (category IN (
    'BLOG', 'SEO_URL', 'BACKLINK', 'CREATIVE', 'REPORT_PDF', 'REPORT_EXCEL', 'IMAGE', 'DOCUMENT', 'OTHER'
  )),
  -- For LINK: full https:// URL. For FILE: storage path "<client_id>/<project_id>/<filename>"
  url                text NOT NULL,
  storage_path       text,
  mime_type          text,
  file_size          bigint,
  is_client_visible  boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now()
);

-- Weekly & Monthly Reports (With Month-over-Month Comparison Metrics JSONB)
CREATE TABLE IF NOT EXISTS public.reports (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id         uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id        uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  type              text NOT NULL CHECK (type IN ('WEEKLY', 'MONTHLY')),
  service_category  text NOT NULL CHECK (service_category IN (
    'SEO', 'DIGITAL_MARKETING', 'SOCIAL_MEDIA', 'WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE'
  )),
  title             text NOT NULL,
  summary           text NOT NULL,
  highlights        text,
  period_start      date NOT NULL,
  period_end        date NOT NULL,
  report_month      text CHECK (report_month IS NULL OR report_month ~ '^\d{4}-\d{2}$'),
  -- Array of { key, label, value, previousValue, unit, changePercent, changeText, direction }
  metrics           jsonb NOT NULL DEFAULT '[]'::jsonb,
  export_file_path  text,
  is_client_visible boolean NOT NULL DEFAULT true,
  published_at      timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- Client Approvals (Creatives, Blog Outlines, Milestones)
CREATE TABLE IF NOT EXISTS public.approval_requests (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id        uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id       uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  requested_by_id  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_by_id   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title            text NOT NULL,
  description      text NOT NULL,
  service_category text NOT NULL CHECK (service_category IN (
    'SEO', 'DIGITAL_MARKETING', 'SOCIAL_MEDIA', 'WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE'
  )),
  attachment_path  text,
  external_url     text,
  status           text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'CHANGES_REQUESTED')),
  due_date         date,
  reviewed_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- Comments & Feedback (Internal notes stay hidden from clients)
CREATE TABLE IF NOT EXISTS public.comments (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id           uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id          uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id           uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name         text,
  author_role         text,
  approval_request_id uuid REFERENCES public.approval_requests(id) ON DELETE CASCADE,
  activity_update_id  uuid REFERENCES public.activity_updates(id) ON DELETE CASCADE,
  body                text NOT NULL,
  is_internal         boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES (Fast Filtering & Searchable Project History)
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_client ON public.profiles(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_client ON public.projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_service ON public.projects(service_category);
CREATE INDEX IF NOT EXISTS idx_milestones_client_proj ON public.milestones(client_id, project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_client_proj ON public.tasks(client_id, project_id);
CREATE INDEX IF NOT EXISTS idx_updates_client_vis ON public.activity_updates(client_id, is_client_visible);
CREATE INDEX IF NOT EXISTS idx_updates_project ON public.activity_updates(project_id);
CREATE INDEX IF NOT EXISTS idx_updates_work_date ON public.activity_updates(work_date DESC);
CREATE INDEX IF NOT EXISTS idx_updates_type ON public.activity_updates(activity_type);
CREATE INDEX IF NOT EXISTS idx_updates_search ON public.activity_updates
  USING GIN (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(keywords,'') || ' ' || coalesce(external_url,'')));
CREATE INDEX IF NOT EXISTS idx_deliverables_client_vis ON public.deliverables(client_id, is_client_visible);
CREATE INDEX IF NOT EXISTS idx_reports_client_vis ON public.reports(client_id, is_client_visible, type);
CREATE INDEX IF NOT EXISTS idx_approvals_client_status ON public.approval_requests(client_id, status);
CREATE INDEX IF NOT EXISTS idx_comments_client_internal ON public.comments(client_id, is_internal);

-- -----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS (Used by RLS — SECURITY DEFINER avoids recursion)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.my_client_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.client_id
  FROM public.profiles p
  JOIN public.clients c ON c.id = p.client_id
  WHERE p.id = auth.uid()
    AND p.role = 'CLIENT'
    AND p.is_active = true
    AND c.status = 'ACTIVE';
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.my_role() IN ('ADMIN', 'EMPLOYEE'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.my_role() = 'ADMIN', false);
$$;

-- -----------------------------------------------------------------------------
-- 4. SAFETY & CONVENIENCE TRIGGERS
-- -----------------------------------------------------------------------------

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clients_updated ON public.clients;
CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated ON public.projects;
CREATE TRIGGER trg_projects_updated BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated ON public.tasks;
CREATE TRIGGER trg_tasks_updated BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_updates_updated ON public.activity_updates;
CREATE TRIGGER trg_updates_updated BEFORE UPDATE ON public.activity_updates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reports_updated ON public.reports;
CREATE TRIGGER trg_reports_updated BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_approvals_updated ON public.approval_requests;
CREATE TRIGGER trg_approvals_updated BEFORE UPDATE ON public.approval_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create an INACTIVE CLIENT profile when a user is added in Supabase Auth.
-- An Admin then activates the profile & assigns role / client_id (see 03_assign_user_roles.sql).
-- Never trusts user-supplied metadata for ADMIN/EMPLOYEE privileges!
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role, is_active)
  VALUES (
    NEW.id,
    NEW.email,
    coalesce(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'CLIENT',
    false
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Prevent non-admin users from changing their own role, client_id, or is_active
CREATE OR REPLACE FUNCTION public.guard_profile_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow SQL Editor / service_role (no auth.uid()) or active ADMINs
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only an Admin can change role, client_id, or active status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile ON public.profiles;
CREATE TRIGGER trg_guard_profile
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_escalation();

-- Auto-sync client_id (and service_category where applicable) from project_id
-- so Admin forms never accidentally attach a record to the wrong client tenant!
CREATE OR REPLACE FUNCTION public.sync_client_from_project()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  proj_client_id uuid;
  proj_service text;
BEGIN
  SELECT client_id, service_category INTO proj_client_id, proj_service
  FROM public.projects WHERE id = NEW.project_id;

  IF proj_client_id IS NULL THEN
    RAISE EXCEPTION 'Referenced project_id does not exist.';
  END IF;

  NEW.client_id := proj_client_id;

  IF TG_TABLE_NAME IN ('activity_updates', 'reports', 'approval_requests') THEN
    NEW.service_category := proj_service;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_milestones ON public.milestones;
CREATE TRIGGER trg_sync_milestones BEFORE INSERT OR UPDATE OF project_id ON public.milestones FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_tasks ON public.tasks;
CREATE TRIGGER trg_sync_tasks BEFORE INSERT OR UPDATE OF project_id ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_updates ON public.activity_updates;
CREATE TRIGGER trg_sync_updates BEFORE INSERT OR UPDATE OF project_id ON public.activity_updates FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_deliverables ON public.deliverables;
CREATE TRIGGER trg_sync_deliverables BEFORE INSERT OR UPDATE OF project_id ON public.deliverables FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_reports ON public.reports;
CREATE TRIGGER trg_sync_reports BEFORE INSERT OR UPDATE OF project_id ON public.reports FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_approvals ON public.approval_requests;
CREATE TRIGGER trg_sync_approvals BEFORE INSERT OR UPDATE OF project_id ON public.approval_requests FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

DROP TRIGGER IF EXISTS trg_sync_comments ON public.comments;
CREATE TRIGGER trg_sync_comments BEFORE INSERT OR UPDATE OF project_id ON public.comments FOR EACH ROW EXECUTE FUNCTION public.sync_client_from_project();

-- Ensure CLIENT users updating approval_requests can ONLY submit a decision
CREATE OR REPLACE FUNCTION public.guard_client_approval_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_staff() THEN
    IF NEW.status NOT IN ('APPROVED', 'CHANGES_REQUESTED') THEN
      RAISE EXCEPTION 'Clients may only set status to APPROVED or CHANGES_REQUESTED.';
    END IF;
    IF NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.attachment_path IS DISTINCT FROM OLD.attachment_path
       OR NEW.external_url IS DISTINCT FROM OLD.external_url
       OR NEW.due_date IS DISTINCT FROM OLD.due_date THEN
      RAISE EXCEPTION 'Clients can only update the approval decision.';
    END IF;
    NEW.reviewed_by_id := auth.uid();
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_approval ON public.approval_requests;
CREATE TRIGGER trg_guard_approval
  BEFORE UPDATE ON public.approval_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_client_approval_update();

-- Validate comments reference items inside the SAME client tenant (& visible if client)
CREATE OR REPLACE FUNCTION public.validate_comment_target()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_client uuid;
  target_visible boolean;
BEGIN
  IF NEW.approval_request_id IS NOT NULL THEN
    SELECT client_id INTO target_client FROM public.approval_requests WHERE id = NEW.approval_request_id;
    IF target_client IS NULL OR target_client <> NEW.client_id THEN
      RAISE EXCEPTION 'Approval request does not belong to this client.';
    END IF;
  END IF;

  IF NEW.activity_update_id IS NOT NULL THEN
    SELECT client_id, is_client_visible INTO target_client, target_visible
    FROM public.activity_updates WHERE id = NEW.activity_update_id;
    IF target_client IS NULL OR target_client <> NEW.client_id THEN
      RAISE EXCEPTION 'Activity update does not belong to this client.';
    END IF;
    IF auth.uid() IS NOT NULL AND NOT public.is_staff() AND target_visible IS NOT TRUE THEN
      RAISE EXCEPTION 'Cannot comment on a private internal note.';
    END IF;
  END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_staff() THEN
    NEW.author_id := auth.uid();
    NEW.is_internal := false;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_comment ON public.comments;
CREATE TRIGGER trg_validate_comment
  BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.validate_comment_target();

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (STRICT TENANT ISOLATION ON EVERY TABLE)
-- -----------------------------------------------------------------------------
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- CLIENTS
DROP POLICY IF EXISTS clients_staff_read ON public.clients;
CREATE POLICY clients_staff_read ON public.clients FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS clients_admin_write ON public.clients;
CREATE POLICY clients_admin_write ON public.clients FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS clients_own_read ON public.clients;
CREATE POLICY clients_own_read ON public.clients FOR SELECT USING (id = public.my_client_id());

-- PROFILES
DROP POLICY IF EXISTS profiles_self_read ON public.profiles;
CREATE POLICY profiles_self_read ON public.profiles FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_staff_read ON public.profiles;
CREATE POLICY profiles_staff_read ON public.profiles FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS profiles_same_client_read ON public.profiles;
CREATE POLICY profiles_same_client_read ON public.profiles FOR SELECT
  USING (
    public.my_client_id() IS NOT NULL AND
    (client_id = public.my_client_id() OR role IN ('ADMIN', 'EMPLOYEE'))
  );

DROP POLICY IF EXISTS profiles_self_update ON public.profiles;
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS profiles_admin_all ON public.profiles;
CREATE POLICY profiles_admin_all ON public.profiles FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PROJECTS
DROP POLICY IF EXISTS projects_staff_read ON public.projects;
CREATE POLICY projects_staff_read ON public.projects FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS projects_admin_insert ON public.projects;
CREATE POLICY projects_admin_insert ON public.projects FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS projects_staff_update ON public.projects;
CREATE POLICY projects_staff_update ON public.projects FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS projects_admin_delete ON public.projects;
CREATE POLICY projects_admin_delete ON public.projects FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS projects_client_read ON public.projects;
CREATE POLICY projects_client_read ON public.projects FOR SELECT USING (client_id = public.my_client_id());

-- PROJECT ASSIGNMENTS (Staff only)
DROP POLICY IF EXISTS assignments_staff_read ON public.project_assignments;
CREATE POLICY assignments_staff_read ON public.project_assignments FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS assignments_admin_write ON public.project_assignments;
CREATE POLICY assignments_admin_write ON public.project_assignments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MILESTONES
DROP POLICY IF EXISTS milestones_staff_all ON public.milestones;
CREATE POLICY milestones_staff_all ON public.milestones FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS milestones_client_read ON public.milestones;
CREATE POLICY milestones_client_read ON public.milestones FOR SELECT USING (client_id = public.my_client_id());

-- TASKS
DROP POLICY IF EXISTS tasks_staff_all ON public.tasks;
CREATE POLICY tasks_staff_all ON public.tasks FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS tasks_client_read ON public.tasks;
CREATE POLICY tasks_client_read ON public.tasks FOR SELECT
  USING (client_id = public.my_client_id() AND is_client_visible = true);

-- ACTIVITY UPDATES (Direct employee publishing + private internal notes)
DROP POLICY IF EXISTS updates_staff_read ON public.activity_updates;
CREATE POLICY updates_staff_read ON public.activity_updates FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS updates_staff_insert ON public.activity_updates;
CREATE POLICY updates_staff_insert ON public.activity_updates FOR INSERT WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS updates_staff_update ON public.activity_updates;
CREATE POLICY updates_staff_update ON public.activity_updates FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS updates_admin_delete ON public.activity_updates;
CREATE POLICY updates_admin_delete ON public.activity_updates FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS updates_client_read ON public.activity_updates;
CREATE POLICY updates_client_read ON public.activity_updates FOR SELECT
  USING (client_id = public.my_client_id() AND is_client_visible = true);

-- DELIVERABLES
DROP POLICY IF EXISTS deliverables_staff_read ON public.deliverables;
CREATE POLICY deliverables_staff_read ON public.deliverables FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS deliverables_staff_insert ON public.deliverables;
CREATE POLICY deliverables_staff_insert ON public.deliverables FOR INSERT WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS deliverables_staff_update ON public.deliverables;
CREATE POLICY deliverables_staff_update ON public.deliverables FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS deliverables_admin_delete ON public.deliverables;
CREATE POLICY deliverables_admin_delete ON public.deliverables FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS deliverables_client_read ON public.deliverables;
CREATE POLICY deliverables_client_read ON public.deliverables FOR SELECT
  USING (client_id = public.my_client_id() AND is_client_visible = true);

-- REPORTS
DROP POLICY IF EXISTS reports_staff_read ON public.reports;
CREATE POLICY reports_staff_read ON public.reports FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS reports_staff_insert ON public.reports;
CREATE POLICY reports_staff_insert ON public.reports FOR INSERT WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS reports_staff_update ON public.reports;
CREATE POLICY reports_staff_update ON public.reports FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS reports_admin_delete ON public.reports;
CREATE POLICY reports_admin_delete ON public.reports FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS reports_client_read ON public.reports;
CREATE POLICY reports_client_read ON public.reports FOR SELECT
  USING (client_id = public.my_client_id() AND is_client_visible = true);

-- APPROVAL REQUESTS
DROP POLICY IF EXISTS approvals_staff_all ON public.approval_requests;
CREATE POLICY approvals_staff_all ON public.approval_requests FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS approvals_client_read ON public.approval_requests;
CREATE POLICY approvals_client_read ON public.approval_requests FOR SELECT USING (client_id = public.my_client_id());

DROP POLICY IF EXISTS approvals_client_decide ON public.approval_requests;
CREATE POLICY approvals_client_decide ON public.approval_requests FOR UPDATE
  USING (client_id = public.my_client_id())
  WITH CHECK (client_id = public.my_client_id() AND status IN ('APPROVED', 'CHANGES_REQUESTED'));

-- COMMENTS
DROP POLICY IF EXISTS comments_staff_all ON public.comments;
CREATE POLICY comments_staff_all ON public.comments FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS comments_client_read ON public.comments;
CREATE POLICY comments_client_read ON public.comments FOR SELECT
  USING (client_id = public.my_client_id() AND is_internal = false);

DROP POLICY IF EXISTS comments_client_insert ON public.comments;
CREATE POLICY comments_client_insert ON public.comments FOR INSERT
  WITH CHECK (
    client_id = public.my_client_id()
    AND is_internal = false
    AND author_id = auth.uid()
  );

-- -----------------------------------------------------------------------------
-- 6. PRIVATE STORAGE BUCKET & TENANT-ISOLATED FILE POLICIES
--    Folder convention: <client_id>/<project_id>/<timestamp>-<filename>
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('wrnxt-deliverables', 'wrnxt-deliverables', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS storage_staff_all ON storage.objects;
CREATE POLICY storage_staff_all ON storage.objects
  FOR ALL
  USING (bucket_id = 'wrnxt-deliverables' AND public.is_staff())
  WITH CHECK (bucket_id = 'wrnxt-deliverables' AND public.is_staff());

DROP POLICY IF EXISTS storage_client_read_own ON storage.objects;
CREATE POLICY storage_client_read_own ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'wrnxt-deliverables'
    AND public.my_client_id() IS NOT NULL
    AND (storage.foldername(name))[1] = public.my_client_id()::text
    AND (
      EXISTS (
        SELECT 1 FROM public.deliverables d
        WHERE d.storage_path = name
          AND d.client_id = public.my_client_id()
          AND d.is_client_visible = true
      )
      OR EXISTS (
        SELECT 1 FROM public.approval_requests a
        WHERE a.attachment_path = name
          AND a.client_id = public.my_client_id()
      )
    )
  );
