'use client';

import React, { useEffect, useState } from 'react';
import { Badge, Card } from '@/components/ui';
import { ActivityUpdateCard, EnrichedActivityUpdate } from '@/components/client/ActivityUpdateCard';
import { getStatusTone } from '@/components/client/statusTone';
import { getDevelopmentHub } from '@/lib/clientQueries';
import { Milestone, Project, ServiceCategory, Task } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

interface ProjectWithMilestones extends Project {
  milestones?: Milestone[];
}

export default function ClientDevelopmentPage() {
  const [projects, setProjects] = useState<ProjectWithMilestones[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<EnrichedActivityUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDevelopmentHub()
      .then((data) => {
        setProjects(data.projects as ProjectWithMilestones[]);
        setTasks(data.tasks as Task[]);
        setActivities(data.activities as EnrichedActivityUpdate[]);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load Development Hub.')
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Website Dev &amp; Custom Software
        </h1>
        <p className="text-sm text-slate-600">
          Development milestones, completed features, pending tasks, testing, and releases.
        </p>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading development workspace...</p>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {projects.length === 0 ? (
              <Card className="lg:col-span-2">
                <p className="text-sm text-slate-500">
                  No website or custom software projects assigned yet.
                </p>
              </Card>
            ) : (
              projects.map((p) => (
                <Card key={p.id} className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge tone="blue">
                        {SERVICE_LABELS[p.service_category as ServiceCategory] ?? p.service_category}
                      </Badge>
                      <h2 className="mt-1.5 text-base font-semibold text-slate-900">{p.name}</h2>
                      {p.description && (
                        <p className="mt-0.5 text-xs text-slate-600">{p.description}</p>
                      )}
                    </div>
                    <Badge tone={getStatusTone(p.status)}>{p.status}</Badge>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-600">
                      <span>Overall Progress</span>
                      <span className="font-semibold">{p.progress_percent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0F2C43]"
                        style={{ width: `${p.progress_percent}%` }}
                      />
                    </div>
                  </div>

                  {(p.milestones ?? []).length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Milestones
                      </p>
                      {p.milestones!.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">{m.title}</span>
                          <div className="flex items-center gap-2">
                            {m.due_date && (
                              <span className="text-slate-400">Due {formatDate(m.due_date)}</span>
                            )}
                            <Badge tone={getStatusTone(m.status)}>{m.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Development Tasks ({tasks.length})
            </h2>
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500">No client-visible tasks yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{t.title}</p>
                      {t.description && (
                        <p className="text-xs text-slate-500">{t.description}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getStatusTone(t.priority)}>{t.priority}</Badge>
                      <Badge tone={getStatusTone(t.status)}>{t.status.replace(/_/g, ' ')}</Badge>
                      <span className="text-xs font-medium text-slate-600">
                        {t.completion_percent}%
                      </span>
                      {t.due_date && (
                        <span className="text-xs text-slate-400">Due {formatDate(t.due_date)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Development Updates &amp; Releases ({activities.length})
            </h2>
            {activities.length === 0 ? (
              <Card>
                <p className="text-sm text-slate-500">No development updates published yet.</p>
              </Card>
            ) : (
              activities.map((act) => <ActivityUpdateCard key={act.id} update={act} />)
            )}
          </div>
        </>
      )}
    </div>
  );
}
