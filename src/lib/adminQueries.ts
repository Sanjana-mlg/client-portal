// Copy into your ADMIN Dashboard Next.js app: src/lib/adminQueries.ts
import { supabase, STORAGE_BUCKET } from './supabaseClient';
import {
  ActivityType,
  Profile,
  ReportMetric,
  ServiceCategory,
  normalizeMetrics,
} from './types';

export async function signInAdmin(email: string, password: string): Promise<Profile> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  const { data: profile, error: pErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (pErr) throw pErr;

  if (profile.role !== 'ADMIN' && profile.role !== 'EMPLOYEE') {
    await supabase.auth.signOut();
    throw new Error('This account does not have Admin Dashboard access.');
  }
  return profile as Profile;
}

export async function getAdminOverview() {
  const [clients, projects, approvals, updates] = await Promise.all([
    supabase.from('clients').select('id', { count: 'exact', head: true }).eq('status', 'ACTIVE'),
    supabase.from('projects').select('id, status'),
    supabase.from('approval_requests').select('*, clients(name), projects(name)').eq('status', 'PENDING'),
    supabase
      .from('activity_updates')
      .select('*, clients(name), projects(name, service_category)')
      .order('work_date', { ascending: false })
      .limit(10),
  ]);

  if (clients.error) throw clients.error;
  if (projects.error) throw projects.error;
  if (approvals.error) throw approvals.error;
  if (updates.error) throw updates.error;

  const allProjects = projects.data ?? [];
  return {
    stats: {
      totalClients: clients.count ?? 0,
      activeProjects: allProjects.filter((p) => p.status === 'ONGOING').length,
      completedProjects: allProjects.filter((p) => p.status === 'COMPLETED').length,
      pendingApprovals: approvals.data?.length ?? 0,
    },
    pendingApprovals: approvals.data ?? [],
    recentUpdates: updates.data ?? [],
  };
}

export async function listClients() {
  const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function createClient(input: {
  name: string;
  company_code: string;
  industry?: string;
  contact_email?: string;
  contact_phone?: string;
}) {
  const { data, error } = await supabase
    .from('clients')
    .insert({ ...input, company_code: input.company_code.toUpperCase().trim() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateClient(
  id: string,
  input: Partial<{
    name: string;
    company_code: string;
    industry: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    status: 'ACTIVE' | 'INACTIVE';
  }>
) {
  const payload = {
    ...input,
    ...(input.company_code ? { company_code: input.company_code.toUpperCase().trim() } : {}),
  };
  const { data, error } = await supabase
    .from('clients')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getClientDetail(clientId: string) {
  const [clientRes, projectsRes, usersRes] = await Promise.all([
    supabase.from('clients').select('*').eq('id', clientId).single(),
    supabase
      .from('projects')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, name, email, role, job_title, client_id, is_active')
      .eq('client_id', clientId)
      .order('name', { ascending: true }),
  ]);

  if (clientRes.error) throw clientRes.error;
  if (projectsRes.error) throw projectsRes.error;
  if (usersRes.error) throw usersRes.error;

  return {
    client: clientRes.data,
    projects: projectsRes.data ?? [],
    users: usersRes.data ?? [],
  };
}

export async function listProjects(clientId?: string) {
  let query = supabase
    .from('projects')
    .select('*, clients(id, name, company_code)')
    .order('updated_at', { ascending: false });
  if (clientId) query = query.eq('client_id', clientId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createProject(input: {
  client_id: string;
  name: string;
  service_category: ServiceCategory;
  description?: string;
  progress_percent?: number;
  start_date?: string;
  target_end_date?: string;
}) {
  const { data, error } = await supabase.from('projects').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateProject(
  id: string,
  input: Partial<{
    name: string;
    service_category: ServiceCategory;
    description: string | null;
    status: 'ONGOING' | 'ON_HOLD' | 'COMPLETED';
    progress_percent: number;
    start_date: string | null;
    target_end_date: string | null;
  }>
) {
  const { data, error } = await supabase
    .from('projects')
    .update(input)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getProjectDetail(projectId: string) {
  const [projRes, tasksRes, milestonesRes, assignmentsRes] = await Promise.all([
    supabase
      .from('projects')
      .select('*, clients(id, name, company_code)')
      .eq('id', projectId)
      .single(),
    supabase
      .from('tasks')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false }),
    supabase
      .from('milestones')
      .select('*')
      .eq('project_id', projectId)
      .order('due_date', { ascending: true }),
    supabase
      .from('project_assignments')
      .select('id, user_id, profiles(id, name, email, job_title, role)')
      .eq('project_id', projectId),
  ]);

  if (projRes.error) throw projRes.error;
  if (tasksRes.error) throw tasksRes.error;
  if (milestonesRes.error) throw milestonesRes.error;
  if (assignmentsRes.error) throw assignmentsRes.error;

  return {
    project: projRes.data,
    tasks: tasksRes.data ?? [],
    milestones: milestonesRes.data ?? [],
    assignments: assignmentsRes.data ?? [],
  };
}

export async function createTask(input: {
  client_id: string;
  project_id: string;
  title: string;
  description?: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  completion_percent?: number;
  due_date?: string;
  is_client_visible?: boolean;
}) {
  const { data, error } = await supabase.from('tasks').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateTask(
  id: string,
  input: Partial<{
    title: string;
    description: string | null;
    status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    completion_percent: number;
    due_date: string | null;
    is_client_visible: boolean;
  }>
) {
  const { data, error } = await supabase.from('tasks').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function createMilestone(input: {
  client_id: string;
  project_id: string;
  title: string;
  description?: string;
  status?: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED';
  due_date?: string;
}) {
  const { data, error } = await supabase.from('milestones').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateMilestone(
  id: string,
  input: Partial<{
    status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED';
    completed_at: string | null;
  }>
) {
  const { data, error } = await supabase.from('milestones').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

/**
 * Direct publishing rule:
 *   is_client_visible: true  -> published immediately to client dashboard
 *   is_client_visible: false -> strictly private internal agency note
 */
export async function postDailyUpdate(input: {
  client_id: string;
  project_id: string;
  service_category: ServiceCategory;
  title: string;
  description: string;
  activity_type: ActivityType;
  external_url?: string;
  keywords?: string;
  status?: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  work_date?: string;
  is_client_visible?: boolean;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', userData.user?.id)
    .single();

  const isVisible = input.activity_type === 'INTERNAL_NOTE' ? false : (input.is_client_visible ?? true);

  const { data, error } = await supabase
    .from('activity_updates')
    .insert({
      ...input,
      author_id: userData.user?.id ?? null,
      author_name: profile?.name ?? 'WRNXT Team',
      is_client_visible: isVisible,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Upload a file (PDF, Excel, image, Word) into private tenant folder:
 *   <client_id>/<project_id>/<timestamp>-<filename>
 * And automatically save a row in `deliverables`.
 */
export async function uploadDeliverableFile(params: {
  file: File;
  clientId: string;
  projectId: string;
  title: string;
  category: string;
  description?: string;
  activityUpdateId?: string;
  isClientVisible?: boolean;
}) {
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${params.clientId}/${params.projectId}/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, params.file, { contentType: params.file.type });
  if (uploadErr) throw uploadErr;

  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('deliverables')
    .insert({
      client_id: params.clientId,
      project_id: params.projectId,
      activity_update_id: params.activityUpdateId ?? null,
      uploaded_by_id: userData.user?.id ?? null,
      title: params.title,
      description: params.description ?? null,
      kind: 'FILE',
      category: params.category,
      url: storagePath,
      storage_path: storagePath,
      mime_type: params.file.type,
      file_size: params.file.size,
      is_client_visible: params.isClientVisible ?? true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function publishReport(input: {
  client_id: string;
  project_id: string;
  service_category: ServiceCategory;
  type: 'WEEKLY' | 'MONTHLY';
  title: string;
  summary: string;
  highlights?: string;
  period_start: string;
  period_end: string;
  report_month?: string; // e.g. "2026-12"
  metrics: ReportMetric[];
  is_client_visible?: boolean;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('reports')
    .insert({
      ...input,
      created_by_id: userData.user?.id ?? null,
      metrics: normalizeMetrics(input.metrics),
      is_client_visible: input.is_client_visible ?? true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listUpdates(filters?: {
  clientId?: string;
  projectId?: string;
  visibility?: 'ALL' | 'PUBLISHED' | 'INTERNAL';
}) {
  let query = supabase
    .from('activity_updates')
    .select('*, clients(id, name), projects(id, name, service_category)')
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.clientId) query = query.eq('client_id', filters.clientId);
  if (filters?.projectId) query = query.eq('project_id', filters.projectId);
  if (filters?.visibility === 'PUBLISHED') query = query.eq('is_client_visible', true);
  if (filters?.visibility === 'INTERNAL') query = query.eq('is_client_visible', false);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function listDeliverables(clientId?: string) {
  let query = supabase
    .from('deliverables')
    .select('*, clients(id, name), projects(id, name)')
    .order('created_at', { ascending: false });
  if (clientId) query = query.eq('client_id', clientId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function addDeliverableLink(input: {
  client_id: string;
  project_id: string;
  title: string;
  category: string;
  url: string;
  description?: string;
  is_client_visible?: boolean;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('deliverables')
    .insert({
      client_id: input.client_id,
      project_id: input.project_id,
      uploaded_by_id: userData.user?.id ?? null,
      title: input.title,
      description: input.description ?? null,
      kind: 'LINK',
      category: input.category,
      url: input.url,
      is_client_visible: input.is_client_visible ?? true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getDeliverableSignedUrl(storagePath: string) {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function listReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('*, clients(id, name), projects(id, name, service_category)')
    .order('published_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listApprovals() {
  const { data, error } = await supabase
    .from('approval_requests')
    .select('*, clients(id, name), projects(id, name), comments(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function postAdminComment(input: {
  client_id: string;
  project_id: string;
  approval_request_id: string;
  body: string;
  is_internal?: boolean;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', userData.user?.id)
    .single();

  const { data, error } = await supabase
    .from('comments')
    .insert({
      ...input,
      author_id: userData.user?.id ?? null,
      author_name: profile?.name ?? 'WRNXT Team',
      author_role: profile?.role ?? 'ADMIN',
      is_internal: input.is_internal ?? false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listTeamMembers() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('role', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function updateUserRole(
  userId: string,
  input: {
    role: 'ADMIN' | 'EMPLOYEE' | 'CLIENT';
    client_id: string | null;
    job_title?: string | null;
    name?: string;
  }
) {
  const { data, error } = await supabase
    .from('profiles')
    .update(input)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listProjectAssignments() {
  const { data, error } = await supabase
    .from('project_assignments')
    .select('*, projects(id, name, clients(name)), profiles(id, name, email, role)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function assignEmployeeToProject(projectId: string, userId: string) {
  const { data, error } = await supabase
    .from('project_assignments')
    .insert({ project_id: projectId, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeProjectAssignment(assignmentId: string) {
  const { error } = await supabase.from('project_assignments').delete().eq('id', assignmentId);
  if (error) throw error;
}

export async function createApprovalRequest(input: {
  client_id: string;
  project_id: string;
  service_category: ServiceCategory;
  title: string;
  description: string;
  external_url?: string;
  attachment_path?: string;
  due_date?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('approval_requests')
    .insert({ ...input, requested_by_id: userData.user?.id ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}
