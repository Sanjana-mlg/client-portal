'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, Search } from 'lucide-react';
import { listProjects, listUpdates, postDailyUpdate } from '@/lib/adminQueries';
import { ActivityType, ActivityUpdate, Project } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

type ProjectRow = Project & { clients?: { id: string; name: string } | null };
type UpdateRow = ActivityUpdate & {
  clients?: { id: string; name: string } | null;
  projects?: { id: string; name: string; service_category: string } | null;
};

const ACTIVITY_TYPES: ActivityType[] = [
  'GENERAL',
  'BLOG_PUBLISHED',
  'ON_PAGE_SEO',
  'BACKLINK',
  'TECHNICAL_SEO',
  'CAMPAIGN',
  'CREATIVE',
  'SOCIAL_POST',
  'REEL',
  'AD_PERFORMANCE',
  'FEATURE',
  'BUG_FIX',
  'TESTING',
  'MILESTONE',
  'RELEASE',
  'INTERNAL_NOTE',
];

export default function AdminUpdatesPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [updates, setUpdates] = useState<UpdateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'PUBLISHED' | 'INTERNAL'>('ALL');

  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activityType, setActivityType] = useState<ActivityType>('GENERAL');
  const [status, setStatus] = useState<'COMPLETED' | 'IN_PROGRESS' | 'PENDING'>('COMPLETED');
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [externalUrl, setExternalUrl] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const [projData, updData] = await Promise.all([listProjects(), listUpdates()]);
      const pList = (projData ?? []) as ProjectRow[];
      setProjects(pList);
      if (!projectId && pList.length > 0) setProjectId(pList[0].id);
      setUpdates((updData ?? []) as UpdateRow[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load updates');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = projects.find((p) => p.id === projectId);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return updates.filter((u) => {
      if (visibilityFilter === 'PUBLISHED' && !u.is_client_visible) return false;
      if (visibilityFilter === 'INTERNAL' && u.is_client_visible) return false;
      if (!q) return true;
      return (
        u.title.toLowerCase().includes(q) ||
        u.description.toLowerCase().includes(q) ||
        (u.keywords ?? '').toLowerCase().includes(q) ||
        (u.external_url ?? '').toLowerCase().includes(q) ||
        (u.clients?.name ?? '').toLowerCase().includes(q) ||
        (u.projects?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [updates, search, visibilityFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;
    setSaving(true);
    setError(null);
    try {
      await postDailyUpdate({
        client_id: selectedProject.client_id,
        project_id: selectedProject.id,
        service_category: selectedProject.service_category,
        title: title.trim(),
        description: description.trim(),
        activity_type: activityType,
        status,
        work_date: workDate,
        external_url: externalUrl.trim() || undefined,
        keywords: keywords.trim() || undefined,
        is_client_visible: activityType === 'INTERNAL_NOTE' ? false : isVisible,
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setKeywords('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post update');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Daily Work Updates</h1>
          <p className="text-sm text-slate-600">
            Post client-visible progress updates or private internal notes.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-2">
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'Post Update'}
        </Button>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">New Work Update</h2>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.clients?.name} — {p.name} ({SERVICE_LABELS[p.service_category]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Activity Type *</label>
              <select
                value={activityType}
                onChange={(e) => {
                  const next = e.target.value as ActivityType;
                  setActivityType(next);
                  if (next === 'INTERNAL_NOTE') setIsVisible(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Published SEO blog: How to Choose the Right Product"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Details *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what was completed, deliverables, or internal notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">External URL (Blog / Link)</label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Keywords (comma-separated)</label>
              <input
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="seo, meta tags, product page"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Work Date</label>
              <input
                type="date"
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'COMPLETED' | 'IN_PROGRESS' | 'PENDING')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="client-visible"
                type="checkbox"
                disabled={activityType === 'INTERNAL_NOTE'}
                checked={activityType === 'INTERNAL_NOTE' ? false : isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <label htmlFor="client-visible" className="text-sm text-slate-700">
                Publish to Client Dashboard (uncheck for private internal agency note)
              </label>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Posting...' : 'Post Update'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search updates, keywords, URLs, clients..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['ALL', 'PUBLISHED', 'INTERNAL'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setVisibilityFilter(v)}
                className={`rounded-md px-3 py-1.5 transition ${
                  visibilityFilter === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <p className="text-sm text-slate-500">Loading updates...</p>
      ) : filtered.length === 0 ? (
        <Card className="text-center text-sm text-slate-500">No updates found.</Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <Card key={u.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{u.title}</h3>
                    <Badge tone={u.is_client_visible ? 'green' : 'amber'}>
                      {u.is_client_visible ? 'Published' : 'Internal Only'}
                    </Badge>
                    <Badge tone="blue">{u.activity_type}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {u.clients?.name} · {u.projects?.name} · {formatDate(u.work_date)} · By{' '}
                    {u.author_name || 'Team'}
                  </p>
                </div>
                <Badge tone={u.status === 'COMPLETED' ? 'green' : 'slate'}>{u.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-700">{u.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                {u.external_url && (
                  <a
                    href={u.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#0F2C43] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Link
                  </a>
                )}
                {u.keywords && <span>Keywords: {u.keywords}</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
