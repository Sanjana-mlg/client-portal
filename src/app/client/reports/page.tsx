'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileDown } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { getReports, getSignedFileUrl } from '@/lib/clientQueries';
import { Report, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

interface EnrichedReport extends Report {
  projects?: { id: string; name: string; service_category: ServiceCategory } | null;
}

export default function ClientReportsPage() {
  const [filterType, setFilterType] = useState<'ALL' | 'MONTHLY' | 'WEEKLY'>('ALL');
  const [reports, setReports] = useState<EnrichedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getReports(filterType === 'ALL' ? undefined : filterType)
      .then((rows) => setReports(rows as EnrichedReport[]))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load reports.'))
      .finally(() => setLoading(false));
  }, [filterType]);

  async function handleDownloadExport(report: EnrichedReport) {
    if (!report.export_file_path) return;
    setDownloadingId(report.id);
    try {
      const url = await getSignedFileUrl(report.export_file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download report file.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Weekly &amp; Monthly Reports</h1>
          <p className="text-sm text-slate-600">
            Performance summaries and month-over-month KPI comparisons.
          </p>
        </div>

        <div className="flex gap-2">
          {(['ALL', 'MONTHLY', 'WEEKLY'] as const).map((t) => (
            <Button
              key={t}
              type="button"
              variant={filterType === t ? 'primary' : 'secondary'}
              onClick={() => setFilterType(t)}
              className="px-3 py-1.5 text-xs"
            >
              {t === 'ALL' ? 'All Reports' : t === 'MONTHLY' ? 'Monthly' : 'Weekly'}
            </Button>
          ))}
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading reports...</p>
      ) : reports.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">No published reports found yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {reports.map((report) => (
            <Card key={report.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={report.type === 'MONTHLY' ? 'blue' : 'slate'}>
                    {report.type}
                  </Badge>
                  <Badge tone="green">
                    {SERVICE_LABELS[report.service_category] ?? report.service_category}
                  </Badge>
                  {report.report_month && (
                    <span className="text-xs font-medium text-slate-500">
                      Month: {report.report_month}
                    </span>
                  )}
                </div>

                <h2 className="text-base font-semibold text-slate-900">{report.title}</h2>
                <p className="text-xs text-slate-500">
                  {report.projects?.name ?? 'Project'} · {formatDate(report.period_start)} –{' '}
                  {formatDate(report.period_end)}
                </p>
                <p className="line-clamp-3 text-sm text-slate-600">{report.summary}</p>

                {Array.isArray(report.metrics) && report.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3">
                    {report.metrics.slice(0, 3).map((m) => (
                      <div key={m.key} className="rounded-lg bg-slate-50 p-2">
                        <p className="truncate text-[11px] text-slate-500">{m.label}</p>
                        <p className="text-sm font-bold text-slate-900">
                          {m.value.toLocaleString()}
                          {m.unit ? ` ${m.unit}` : ''}
                        </p>
                        {m.changeText && (
                          <p
                            className={`text-[11px] font-medium ${
                              m.direction === 'up'
                                ? 'text-emerald-700'
                                : m.direction === 'down'
                                  ? 'text-rose-600'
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
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/client/reports/${report.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2C43] hover:underline"
                >
                  View Full Report
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {report.export_file_path && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={downloadingId === report.id}
                    onClick={() => handleDownloadExport(report)}
                    className="px-3 py-1.5 text-xs"
                  >
                    <FileDown className="mr-1.5 h-3.5 w-3.5" />
                    {downloadingId === report.id ? 'Preparing...' : 'Download Attachment'}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
