'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { ActivityUpdateCard, EnrichedActivityUpdate } from '@/components/client/ActivityUpdateCard';
import { getClientProjects, searchProjectHistory } from '@/lib/clientQueries';
import { ActivityType, Comment, ServiceCategory } from '@/lib/types';
import { SERVICE_LABELS } from '@/lib/utils';

const ACTIVITY_TYPES: ActivityType[] = [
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
  'GENERAL',
];

interface ProjectOption {
  id: string;
  name: string;
  service_category: ServiceCategory;
}

export default function ClientHistoryPage() {
  const [q, setQ] = useState('');
  const [projectId, setProjectId] = useState('');
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory | ''>('');
  const [activityType, setActivityType] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [status, setStatus] = useState<'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [results, setResults] = useState<EnrichedActivityUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await searchProjectHistory({
        q: q || undefined,
        projectId: projectId || undefined,
        serviceCategory: serviceCategory || undefined,
        activityType: activityType || undefined,
        authorName: authorName.trim() || undefined,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setResults(data as EnrichedActivityUpdate[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search project history.');
    } finally {
      setLoading(false);
    }
  }, [q, projectId, serviceCategory, activityType, authorName, status, from, to]);

  useEffect(() => {
    getClientProjects()
      .then((list) => setProjects(list as ProjectOption[]))
      .catch(() => {});
  }, []);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  function handleReset() {
    setQ('');
    setProjectId('');
    setServiceCategory('');
    setActivityType('');
    setAuthorName('');
    setStatus('');
    setFrom('');
    setTo('');
  }

  function handleCommentAdded(updateId: string, comment: Comment) {
    setResults((prev) =>
      prev.map((u) =>
        u.id === updateId ? { ...u, comments: [...(u.comments ?? []), comment] } : u
      )
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Searchable Project History</h1>
        <p className="text-sm text-slate-600">
          Find any past blog, URL, creative, or completed task across your projects.
        </p>
      </div>

      <Card className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, description, keywords, or URL..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#0F2C43] focus:outline-none"
            />
          </div>

          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F2C43] focus:outline-none"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={serviceCategory}
            onChange={(e) => setServiceCategory(e.target.value as ServiceCategory | '')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F2C43] focus:outline-none"
          >
            <option value="">All Services</option>
            {(Object.keys(SERVICE_LABELS) as ServiceCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {SERVICE_LABELS[cat]}
              </option>
            ))}
          </select>

          <select
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F2C43] focus:outline-none"
          >
            <option value="">All Activity Types</option>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | '')
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F2C43] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="PENDING">PENDING</option>
          </select>

          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Team member name (exact)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              aria-label="From date"
              className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-xs focus:border-[#0F2C43] focus:outline-none"
            />
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              aria-label="To date"
              className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-xs focus:border-[#0F2C43] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            {loading ? 'Searching...' : `${results.length} matching ${results.length === 1 ? 'record' : 'records'}`}
          </p>
          <Button type="button" variant="secondary" onClick={handleReset} className="px-3 py-1.5 text-xs">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset Filters
          </Button>
        </div>
      </Card>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {!loading && results.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">No historical records match these filters.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {results.map((item) => (
            <ActivityUpdateCard
              key={item.id}
              update={item}
              onCommentAdded={handleCommentAdded}
            />
          ))}
        </div>
      )}
    </div>
  );
}
