// Copy into the CLIENT Dashboard Next.js app: src/lib/clientQueries.ts
// SECURITY: Supabase Row Level Security (RLS) automatically restricts EVERY query
// below to the logged-in client's own `client_id` AND `is_client_visible = true`!
import { supabase, STORAGE_BUCKET } from './supabaseClient';
import { Profile, ServiceCategory } from './types';

export async function signInClient(email: string, password: string): Promise<Profile> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  const { data: profile, error: pErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (pErr) throw pErr;

  if (profile.role !== 'CLIENT' || !profile.client_id) {
    await supabase.auth.signOut();
    throw new Error('This account does not have active Client Portal access.');
  }
  return profile as Profile;
}

export async function getClientOverview() {
  const [projects, recentUpdates, pendingApprovals, latestMonthlyReports] = await Promise.all([
    supabase.from('projects').select('*, milestones(*)').order('updated_at', { ascending: false }),
    supabase
      .from('activity_updates')
      .select('*, projects(id, name, service_category)')
      .order('work_date', { ascending: false })
      .limit(8),
    supabase
      .from('approval_requests')
      .select('*, projects(id, name)')
      .eq('status', 'PENDING')
      .order('due_date', { ascending: true }),
    supabase
      .from('reports')
      .select('*, projects(id, name, service_category)')
      .eq('type', 'MONTHLY')
      .order('report_month', { ascending: false })
      .limit(3),
  ]);

  if (projects.error) throw projects.error;
  if (recentUpdates.error) throw recentUpdates.error;
  if (pendingApprovals.error) throw pendingApprovals.error;
  if (latestMonthlyReports.error) throw latestMonthlyReports.error;

  const list = projects.data ?? [];
  const overallProgress = list.length
    ? Math.round(list.reduce((sum, p) => sum + p.progress_percent, 0) / list.length)
    : 0;

  return {
    summary: {
      activeProjects: list.filter((p) => p.status === 'ONGOING').length,
      completedProjects: list.filter((p) => p.status === 'COMPLETED').length,
      overallProgressPercent: overallProgress,
      pendingApprovalsCount: pendingApprovals.data?.length ?? 0,
    },
    projects: list,
    recentUpdates: recentUpdates.data ?? [],
    pendingApprovals: pendingApprovals.data ?? [],
    latestMonthlyReports: latestMonthlyReports.data ?? [],
  };
}

/**
 * Searchable Project History (Core Feature)
 * Supports filtering by: keyword/URL, service category, activity type,
 * employee name, status, project, and date range.
 */
export async function searchProjectHistory(filters: {
  q?: string;
  projectId?: string;
  serviceCategory?: ServiceCategory;
  activityType?: string;
  authorName?: string;
  status?: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  from?: string;
  to?: string;
} = {}) {
  let query = supabase
    .from('activity_updates')
    .select('*, projects(id, name, service_category), deliverables(*), comments(*)')
    .order('work_date', { ascending: false });

  if (filters.projectId) query = query.eq('project_id', filters.projectId);
  if (filters.serviceCategory) query = query.eq('service_category', filters.serviceCategory);
  if (filters.activityType) query = query.eq('activity_type', filters.activityType);
  if (filters.authorName) query = query.eq('author_name', filters.authorName);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.from) query = query.gte('work_date', filters.from);
  if (filters.to) query = query.lte('work_date', filters.to);
  if (filters.q?.trim()) {
    const term = filters.q.trim().replace(/,/g, ' ');
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,keywords.ilike.%${term}%,external_url.ilike.%${term}%`
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/** Service Tracking Hubs */
export async function getSeoHub(q?: string) {
  const [activities, links, trend] = await Promise.all([
    searchProjectHistory({ serviceCategory: 'SEO', q }),
    supabase
      .from('deliverables')
      .select('*')
      .in('category', ['BLOG', 'SEO_URL', 'BACKLINK'])
      .order('created_at', { ascending: false }),
    supabase
      .from('reports')
      .select('report_month, title, metrics')
      .eq('service_category', 'SEO')
      .eq('type', 'MONTHLY')
      .order('report_month', { ascending: true }),
  ]);

  if (links.error) throw links.error;
  if (trend.error) throw trend.error;
  return { activities, links: links.data ?? [], monthlyTrend: trend.data ?? [] };
}

export async function getMarketingHub() {
  const [activities, creatives, reports] = await Promise.all([
    supabase
      .from('activity_updates')
      .select('*, projects(id, name, service_category)')
      .in('service_category', ['DIGITAL_MARKETING', 'SOCIAL_MEDIA'])
      .order('work_date', { ascending: false }),
    supabase
      .from('deliverables')
      .select('*')
      .in('category', ['CREATIVE', 'IMAGE'])
      .order('created_at', { ascending: false }),
    supabase
      .from('reports')
      .select('*')
      .in('service_category', ['DIGITAL_MARKETING', 'SOCIAL_MEDIA'])
      .order('period_end', { ascending: false }),
  ]);
  if (activities.error) throw activities.error;
  if (creatives.error) throw creatives.error;
  if (reports.error) throw reports.error;
  return { activities: activities.data ?? [], creatives: creatives.data ?? [], reports: reports.data ?? [] };
}

export async function getDevelopmentHub() {
  const [projects, tasks, activities] = await Promise.all([
    supabase
      .from('projects')
      .select('*, milestones(*)')
      .in('service_category', ['WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE']),
    supabase
      .from('tasks')
      .select('*, projects!inner(service_category)')
      .in('projects.service_category', ['WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE'])
      .order('due_date', { ascending: true }),
    supabase
      .from('activity_updates')
      .select('*, projects(id, name)')
      .in('service_category', ['WEBSITE_DEVELOPMENT', 'CUSTOM_SOFTWARE'])
      .order('work_date', { ascending: false }),
  ]);
  if (projects.error) throw projects.error;
  if (tasks.error) throw tasks.error;
  if (activities.error) throw activities.error;
  return { projects: projects.data ?? [], tasks: tasks.data ?? [], activities: activities.data ?? [] };
}

/** Weekly & Monthly Reports */
export async function getReports(type?: 'WEEKLY' | 'MONTHLY') {
  let query = supabase
    .from('reports')
    .select('*, projects(id, name, service_category)')
    .order('period_end', { ascending: false });
  if (type) query = query.eq('type', type);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getReportById(id: string) {
  const { data, error } = await supabase
    .from('reports')
    .select('*, projects(id, name, service_category)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getClientProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, service_category, status')
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Documents Library & Secure File Download */
export async function getDocuments(category?: string) {
  let query = supabase
    .from('deliverables')
    .select('*, projects(id, name, service_category)')
    .order('created_at', { ascending: false });
  if (category) query = query.eq('category', category);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/**
 * Generates a temporary signed download URL (valid 10 minutes).
 * Supabase Storage RLS blocks cross-tenant access automatically!
 */
export async function getSignedFileUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 600);
  if (error) throw error;
  return data.signedUrl;
}

/** Approvals & Feedback */
export async function getApprovals(status?: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED') {
  let query = supabase
    .from('approval_requests')
    .select('*, projects(id, name, service_category), comments(*)')
    .order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function respondToApproval(params: {
  approvalId: string;
  projectId: string;
  clientId: string;
  status: 'APPROVED' | 'CHANGES_REQUESTED';
  comment?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', userData.user?.id)
    .single();

  const { data, error } = await supabase
    .from('approval_requests')
    .update({ status: params.status })
    .eq('id', params.approvalId)
    .select()
    .single();
  if (error) throw error;

  if (params.comment?.trim()) {
    const { error: cErr } = await supabase.from('comments').insert({
      client_id: params.clientId,
      project_id: params.projectId,
      author_id: userData.user?.id ?? null,
      author_name: profile?.name ?? 'Client',
      author_role: profile?.role ?? 'CLIENT',
      approval_request_id: params.approvalId,
      body: params.comment.trim(),
      is_internal: false,
    });
    if (cErr) throw cErr;
  }

  return data;
}

export async function postClientComment(params: {
  clientId: string;
  projectId: string;
  approvalRequestId?: string;
  activityUpdateId?: string;
  body: string;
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
      client_id: params.clientId,
      project_id: params.projectId,
      author_id: userData.user?.id ?? null,
      author_name: profile?.name ?? 'Client',
      author_role: profile?.role ?? 'CLIENT',
      approval_request_id: params.approvalRequestId ?? null,
      activity_update_id: params.activityUpdateId ?? null,
      body: params.body.trim(),
      is_internal: false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
