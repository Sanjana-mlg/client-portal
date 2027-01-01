'use client';

import React, { useEffect, useState } from 'react';
import { getAdminOverview } from '@/lib/adminQueries';
import { Badge, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';
import { ServiceCategory } from '@/lib/types';

type OverviewData = Awaited<ReturnType<typeof getAdminOverview>>;

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load overview'));
  }, []);

  if (error) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">
        Error loading Admin Overview: {error}
      </Card>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading agency overview...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin Overview</h1>
        <p className="text-sm text-slate-600">Live snapshot from Supabase across all clients and services.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Active Clients</p>
          <p className="mt-2 text-3xl font-bold text-[#0F2C43]">{data.stats.totalClients}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Ongoing Projects</p>
          <p className="mt-2 text-3xl font-bold text-[#0F2C43]">{data.stats.activeProjects}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Completed Projects</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{data.stats.completedProjects}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Pending Approvals</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{data.stats.pendingApprovals}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Recent Work Updates</h2>
          <div className="space-y-3">
            {data.recentUpdates.length === 0 ? (
              <p className="text-sm text-slate-500">No updates posted yet.</p>
            ) : (
              data.recentUpdates.map((u) => (
                <div key={u.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{u.title}</p>
                      <p className="text-xs text-slate-500">
                        {u.clients?.name} · {u.projects?.name} · {formatDate(u.work_date)}
                      </p>
                    </div>
                    <Badge tone={u.is_client_visible ? 'green' : 'amber'}>
                      {u.is_client_visible ? 'Published' : 'Internal'}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{u.description}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Pending Client Approvals</h2>
          <div className="space-y-3">
            {data.pendingApprovals.length === 0 ? (
              <p className="text-sm text-slate-500">No pending approvals.</p>
            ) : (
              data.pendingApprovals.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{a.title}</p>
                    <Badge tone="amber">{a.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {a.clients?.name} · {a.projects?.name} ·{' '}
                    {SERVICE_LABELS[a.service_category as ServiceCategory] ?? a.service_category}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
