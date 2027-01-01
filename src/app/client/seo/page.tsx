'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Search, TrendingUp } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { ActivityUpdateCard, EnrichedActivityUpdate } from '@/components/client/ActivityUpdateCard';
import { getSeoHub } from '@/lib/clientQueries';
import { Comment, Deliverable, ReportMetric } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface SeoTrendRow {
  report_month: string | null;
  title: string;
  metrics: ReportMetric[];
}

export default function ClientSeoPage() {
  const [q, setQ] = useState('');
  const [activities, setActivities] = useState<EnrichedActivityUpdate[]>([]);
  const [links, setLinks] = useState<Deliverable[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<SeoTrendRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSeo = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSeoHub(q || undefined);
      setActivities(data.activities as EnrichedActivityUpdate[]);
      setLinks(data.links as Deliverable[]);
      setMonthlyTrend(data.monthlyTrend as SeoTrendRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load SEO Tracking Hub.');
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    loadSeo();
  }, [loadSeo]);

  function handleCommentAdded(updateId: string, comment: Comment) {
    setActivities((prev) =>
      prev.map((u) =>
        u.id === updateId ? { ...u, comments: [...(u.comments ?? []), comment] } : u
      )
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">SEO Tracking Hub</h1>
          <p className="text-sm text-slate-600">
            Published blogs, backlinks, keyword rankings, technical SEO, and monthly trends.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search blogs, keywords, or URLs..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0F2C43] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {monthlyTrend.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#0F2C43]" />
            <h2 className="text-base font-semibold text-slate-900">Monthly SEO Trend</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {monthlyTrend.map((row, idx) => (
              <div
                key={`${row.report_month ?? idx}-${row.title}`}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3"
              >
                <p className="text-xs font-semibold text-[#0F2C43]">
                  {row.report_month ?? 'Monthly Report'} · {row.title}
                </p>
                <div className="mt-2 space-y-1">
                  {(row.metrics ?? []).map((m) => (
                    <div key={m.key} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">{m.label}</span>
                      <span className="font-semibold text-slate-900">
                        {m.value.toLocaleString()}
                        {m.changeText ? (
                          <span className="ml-1.5 text-emerald-700">({m.changeText})</span>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Published Blogs, SEO URLs &amp; Backlinks ({links.length})
        </h2>
        {links.length === 0 ? (
          <p className="text-sm text-slate-500">No published SEO links or blogs yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {links.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="blue">{item.category.replace(/_/g, ' ')}</Badge>
                    <p className="text-sm font-medium text-slate-900">{item.title}</p>
                  </div>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">{formatDate(item.created_at)}</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2C43] hover:underline"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          SEO Activity History ({activities.length})
        </h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading SEO updates...</p>
        ) : activities.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-500">No SEO activities found.</p>
          </Card>
        ) : (
          activities.map((act) => (
            <ActivityUpdateCard
              key={act.id}
              update={act}
              onCommentAdded={handleCommentAdded}
            />
          ))
        )}
      </div>
    </div>
  );
}
