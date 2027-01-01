'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import { listProjects, listReports, publishReport } from '@/lib/adminQueries';
import { Project, REPORT_TEMPLATES, Report, ReportMetric } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

type ProjectRow = Project & { clients?: { id: string; name: string } | null };
type ReportRow = Report & {
  clients?: { id: string; name: string } | null;
  projects?: { id: string; name: string; service_category: string } | null;
};

export default function AdminReportsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<'WEEKLY' | 'MONTHLY'>('MONTHLY');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [highlights, setHighlights] = useState('');
  const [periodStart, setPeriodStart] = useState(() => new Date().toISOString().slice(0, 8) + '01');
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportMonth, setReportMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [metricValues, setMetricValues] = useState<Record<string, { value: string; prev: string }>>({});
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const [projData, repData] = await Promise.all([listProjects(), listReports()]);
      const pList = (projData ?? []) as ProjectRow[];
      setProjects(pList);
      if (!projectId && pList.length > 0) setProjectId(pList[0].id);
      setReports((repData ?? []) as ReportRow[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = projects.find((p) => p.id === projectId);
  const templateMetrics = selectedProject ? REPORT_TEMPLATES[selectedProject.service_category] : [];

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;
    setSaving(true);
    setError(null);
    try {
      const metrics: ReportMetric[] = templateMetrics
        .filter((m) => metricValues[m.key]?.value !== undefined && metricValues[m.key]?.value !== '')
        .map((m) => {
          const val = Number(metricValues[m.key].value);
          const prevStr = metricValues[m.key]?.prev;
          const prev = prevStr !== undefined && prevStr !== '' ? Number(prevStr) : undefined;
          return {
            key: m.key,
            label: m.label,
            value: val,
            ...(prev !== undefined ? { previousValue: prev } : {}),
            ...(m.unit ? { unit: m.unit } : {}),
          };
        });

      await publishReport({
        client_id: selectedProject.client_id,
        project_id: selectedProject.id,
        service_category: selectedProject.service_category,
        type,
        title: title.trim(),
        summary: summary.trim(),
        highlights: highlights.trim() || undefined,
        period_start: periodStart,
        period_end: periodEnd,
        report_month: type === 'MONTHLY' ? reportMonth : undefined,
        metrics,
        is_client_visible: true,
      });

      setTitle('');
      setSummary('');
      setHighlights('');
      setMetricValues({});
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish report');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Reports & Comparisons</h1>
          <p className="text-sm text-slate-600">
            Publish weekly & monthly performance reports with automatic month-to-month comparisons.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-2">
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'Publish Report'}
        </Button>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Report Builder</h2>
          <form onSubmit={handlePublish} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setMetricValues({});
                }}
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
              <label className="mb-1 block text-xs font-medium text-slate-700">Report Type *</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'WEEKLY' | 'MONTHLY')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="MONTHLY">MONTHLY</option>
                <option value="WEEKLY">WEEKLY</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Report Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Monthly SEO Performance | December 2026"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Period Start *</label>
              <input
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Period End *</label>
              <input
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {type === 'MONTHLY' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Report Month (YYYY-MM)</label>
                <input
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Executive Summary *</label>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Key wins, traffic changes, and work completed..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {templateMetrics.length > 0 && (
              <div className="sm:col-span-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {selectedProject ? SERVICE_LABELS[selectedProject.service_category] : ''} Metrics (Optional previous value auto-calculates % change)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {templateMetrics.map((m) => (
                    <div key={m.key} className="rounded-lg border border-slate-200 p-3">
                      <p className="mb-2 text-xs font-medium text-slate-800">{m.label}</p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="Current"
                          value={metricValues[m.key]?.value ?? ''}
                          onChange={(e) =>
                            setMetricValues((prev) => ({
                              ...prev,
                              [m.key]: { value: e.target.value, prev: prev[m.key]?.prev ?? '' },
                            }))
                          }
                          className="rounded border border-slate-300 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Previous"
                          value={metricValues[m.key]?.prev ?? ''}
                          onChange={(e) =>
                            setMetricValues((prev) => ({
                              ...prev,
                              [m.key]: { value: prev[m.key]?.value ?? '', prev: e.target.value },
                            }))
                          }
                          className="rounded border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Publishing...' : 'Publish Report'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading reports...</p>
      ) : reports.length === 0 ? (
        <Card className="text-center text-sm text-slate-500">No reports published yet.</Card>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#0F2C43]" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{r.title}</h3>
                    <p className="text-xs text-slate-500">
                      {r.clients?.name} · {r.projects?.name} · {formatDate(r.period_start)} –{' '}
                      {formatDate(r.period_end)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Badge tone="blue">{r.type}</Badge>
                  <Badge tone="green">{SERVICE_LABELS[r.service_category]}</Badge>
                </div>
              </div>

              <p className="mt-2 text-sm text-slate-700">{r.summary}</p>

              {Array.isArray(r.metrics) && r.metrics.length > 0 && (
                <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {r.metrics.map((m) => (
                    <div key={m.key} className="rounded-lg bg-slate-50 p-2.5">
                      <p className="text-[11px] font-medium text-slate-500">{m.label}</p>
                      <p className="mt-0.5 text-base font-bold text-slate-900">
                        {m.value.toLocaleString()}
                      </p>
                      {m.changeText && (
                        <p
                          className={`text-xs font-medium ${
                            m.direction === 'up'
                              ? 'text-emerald-700'
                              : m.direction === 'down'
                              ? 'text-rose-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {m.changeText}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
