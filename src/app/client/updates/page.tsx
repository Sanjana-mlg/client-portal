'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card } from '@/components/ui';
import { ActivityUpdateCard, EnrichedActivityUpdate } from '@/components/client/ActivityUpdateCard';
import { getClientProjects, searchProjectHistory } from '@/lib/clientQueries';
import { Comment, ServiceCategory } from '@/lib/types';
import { SERVICE_LABELS } from '@/lib/utils';

interface ProjectOption {
  id: string;
  name: string;
  service_category: ServiceCategory;
}

export default function ClientUpdatesPage() {
  const [updates, setUpdates] = useState<EnrichedActivityUpdate[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectId, setProjectId] = useState('');
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, projList] = await Promise.all([
        searchProjectHistory({
          projectId: projectId || undefined,
          serviceCategory: serviceCategory || undefined,
        }),
        getClientProjects(),
      ]);
      setUpdates(rows as EnrichedActivityUpdate[]);
      setProjects(projList as ProjectOption[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load daily updates.');
    } finally {
      setLoading(false);
    }
  }, [projectId, serviceCategory]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleCommentAdded(updateId: string, comment: Comment) {
    setUpdates((prev) =>
      prev.map((u) =>
        u.id === updateId ? { ...u, comments: [...(u.comments ?? []), comment] } : u
      )
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Daily Updates</h1>
          <p className="text-sm text-slate-600">
            Chronological feed of published work completed by the WRNXT team.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading published updates...</p>
      ) : updates.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">
            No published updates match the selected filter yet.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {updates.map((update) => (
            <ActivityUpdateCard
              key={update.id}
              update={update}
              onCommentAdded={handleCommentAdded}
            />
          ))}
        </div>
      )}
    </div>
  );
}
