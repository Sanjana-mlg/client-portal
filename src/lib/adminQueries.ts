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

  if (!profile.is_active || profile.role !== 'ADMIN') {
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
