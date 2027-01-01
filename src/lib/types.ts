// Copy into BOTH Next.js apps: src/lib/types.ts

export type Role = 'ADMIN' | 'EMPLOYEE' | 'CLIENT';

export type ServiceCategory =
  | 'SEO'
  | 'DIGITAL_MARKETING'
  | 'SOCIAL_MEDIA'
  | 'WEBSITE_DEVELOPMENT'
  | 'CUSTOM_SOFTWARE';

export type ActivityType =
  | 'BLOG_PUBLISHED'
  | 'ON_PAGE_SEO'
  | 'BACKLINK'
  | 'TECHNICAL_SEO'
  | 'CAMPAIGN'
  | 'CREATIVE'
  | 'SOCIAL_POST'
  | 'REEL'
  | 'AD_PERFORMANCE'
  | 'FEATURE'
  | 'BUG_FIX'
  | 'TESTING'
  | 'MILESTONE'
  | 'RELEASE'
  | 'INTERNAL_NOTE'
  | 'GENERAL';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  job_title: string | null;
  client_id: string | null;
  is_active: boolean;
}

export interface Client {
  id: string;
  name: string;
  company_code: string;
  industry: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  name: string;
  service_category: ServiceCategory;
  description: string | null;
  status: 'ONGOING' | 'ON_HOLD' | 'COMPLETED';
  progress_percent: number;
  start_date: string | null;
  target_end_date: string | null;
  created_at: string;
}

export interface Milestone {
  id: string;
  client_id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED';
  due_date: string | null;
  completed_at: string | null;
}

export interface Task {
  id: string;
  client_id: string;
  project_id: string;
  assignee_id: string | null;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  completion_percent: number;
  due_date: string | null;
  is_client_visible: boolean;
}

export interface ActivityUpdate {
  id: string;
  client_id: string;
  project_id: string;
  author_id: string | null;
  author_name: string | null;
  title: string;
  description: string;
  service_category: ServiceCategory;
  activity_type: ActivityType;
  external_url: string | null;
  keywords: string | null;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  work_date: string;
  is_client_visible: boolean;
  created_at: string;
}

export interface Deliverable {
  id: string;
  client_id: string;
  project_id: string;
  activity_update_id: string | null;
  title: string;
  description: string | null;
  kind: 'FILE' | 'LINK';
  category: string;
  url: string;
  storage_path: string | null;
  mime_type: string | null;
  file_size: number | null;
  is_client_visible: boolean;
  created_at: string;
}

export interface ReportMetric {
  key: string;
  label: string;
  value: number;
  previousValue?: number;
  unit?: string;
  changePercent?: number;
  changeText?: string;
  direction?: 'up' | 'down' | 'flat';
}

export interface Report {
  id: string;
  client_id: string;
  project_id: string;
  type: 'WEEKLY' | 'MONTHLY';
  service_category: ServiceCategory;
  title: string;
  summary: string;
  highlights: string | null;
  period_start: string;
  period_end: string;
  report_month: string | null;
  metrics: ReportMetric[];
  export_file_path: string | null;
  is_client_visible: boolean;
  published_at: string;
}

export interface ApprovalRequest {
  id: string;
  client_id: string;
  project_id: string;
  title: string;
  description: string;
  service_category: ServiceCategory;
  attachment_path: string | null;
  external_url: string | null;
  status: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  due_date: string | null;
  reviewed_at: string | null;
}

export interface Comment {
  id: string;
  client_id: string;
  project_id: string;
  author_id: string | null;
  author_name: string | null;
  author_role: string | null;
  approval_request_id: string | null;
  activity_update_id: string | null;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export const REPORT_TEMPLATES: Record<ServiceCategory, Array<{ key: string; label: string; unit?: string }>> = {
  SEO: [
    { key: 'organic_clicks', label: 'Organic clicks' },
    { key: 'impressions', label: 'Impressions' },
    { key: 'keywords_ranking', label: 'Keywords ranking', unit: 'keywords' },
    { key: 'published_blogs', label: 'Published blogs', unit: 'blogs' },
    { key: 'backlinks_built', label: 'Backlinks built', unit: 'backlinks' },
  ],
  DIGITAL_MARKETING: [
    { key: 'reach', label: 'Reach' },
    { key: 'engagement', label: 'Engagement' },
    { key: 'leads', label: 'Leads', unit: 'leads' },
    { key: 'ad_spend', label: 'Ad spend', unit: 'INR' },
    { key: 'conversion_rate', label: 'Conversion rate', unit: '%' },
  ],
  SOCIAL_MEDIA: [
    { key: 'posts', label: 'Posts published', unit: 'posts' },
    { key: 'reels', label: 'Reels published', unit: 'reels' },
    { key: 'followers', label: 'Followers' },
    { key: 'engagement_rate', label: 'Engagement rate', unit: '%' },
  ],
  WEBSITE_DEVELOPMENT: [
    { key: 'features_delivered', label: 'Features delivered', unit: 'features' },
    { key: 'completed_tasks', label: 'Completed tasks', unit: 'tasks' },
    { key: 'bugs_fixed', label: 'Bugs fixed', unit: 'bugs' },
    { key: 'pending_tasks', label: 'Pending work', unit: 'tasks' },
  ],
  CUSTOM_SOFTWARE: [
    { key: 'milestones_hit', label: 'Development milestones', unit: 'milestones' },
    { key: 'tests_passed', label: 'Test cases passed', unit: 'tests' },
    { key: 'releases', label: 'Releases deployed', unit: 'releases' },
    { key: 'open_bugs', label: 'Open issues', unit: 'issues' },
  ],
};

/**
 * Automatically calculates changePercent, direction, and changeText (e.g. "↑ 18.5%")
 * whenever previousValue is provided.
 */
export function normalizeMetrics(metrics: ReportMetric[]): ReportMetric[] {
  return metrics.map((m) => {
    if (typeof m.previousValue === 'number' && m.previousValue > 0 && m.changePercent === undefined) {
      const diff = m.value - m.previousValue;
      const pct = Number(((diff / m.previousValue) * 100).toFixed(1));
      const direction: 'up' | 'down' | 'flat' = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
      const arrow = direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→';
      return {
        ...m,
        changePercent: pct,
        direction,
        changeText: m.changeText ?? `${arrow} ${Math.abs(pct)}%`,
      };
    }
    return m;
  });
}
