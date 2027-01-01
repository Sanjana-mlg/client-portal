'use client';

import React, { useEffect, useState } from 'react';
import { getClientOverview } from '@/lib/clientQueries';
import { Badge, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';
import { ServiceCategory } from '@/lib/types';

type ClientOverviewData = Awaited<ReturnType<typeof getClientOverview>>;

export default function ClientDashboardPage() {
  const [data, setData] = useState<ClientOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getClientOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load workspace'));
  }, []);

  if (error) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">
        Error loading Client Overview: {error}
      </Card>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading your projects...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-600">Here is the latest progress across your active projects.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Active Projects</p>
          <p className="mt-2 text-3xl font-bold text-[#0F2C43]">{data.summary.activeProjects}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Overall Progress</p>
          <p className="mt-2 text-3xl font-bold text-sky-700">{data.summary.overallProgressPercent}%</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Completed Projects</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{data.summary.completedProjects}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase text-slate-500">Pending Approvals</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{data.summary.pendingApprovalsCount}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Your Projects</h2>
          <div className="space-y-3">
            {data.projects.length === 0 ? (
              <p className="text-sm text-slate-500">No projects assigned yet.</p>
            ) : (
              data.projects.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {SERVICE_LABELS[p.service_category as ServiceCategory] ?? p.service_category}
                      </p>
                    </div>
                    <Badge tone={p.status === 'COMPLETED' ? 'green' : 'blue'}>{p.status}</Badge>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0F2C43]"
                      style={{ width: `${p.progress_percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-slate-500">{p.progress_percent}% complete</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-slate-900">Recent Published Updates</h2>
          <div className="space-y-3">
            {data.recentUpdates.length === 0 ? (
              <p className="text-sm text-slate-500">No published updates yet.</p>
            ) : (
              data.recentUpdates.map((u) => (
                <div key={u.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{u.title}</p>
                    <span className="shrink-0 text-xs text-slate-500">{formatDate(u.work_date)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{u.projects?.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{u.description}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
