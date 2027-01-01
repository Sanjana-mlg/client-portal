'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, FileDown, Printer } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { getReportById, getSignedFileUrl } from '@/lib/clientQueries';
import { Report, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

interface EnrichedReport extends Report {
  projects?: { id: string; name: string; service_category: ServiceCategory } | null;
}

export default function ClientReportDetailPage() {
  const params = useParams<{ id: string }>();
  const reportId = params?.id;

  const [report, setReport] = useState<EnrichedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    getReportById(reportId)
      .then((row) => setReport(row as EnrichedReport))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load report.'))
      .finally(() => setLoading(false));
  }, [reportId]);

  async function handleDownloadAttachment() {
    if (!report?.export_file_path) return;
    setDownloading(true);
    try {
      const url = await getSignedFileUrl(report.export_file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download attachment.');
    } finally {
      setDownloading(false);
    }
  }

  function handleExportCsv() {
    if (!report) return;
    const header = ['Metric', 'Current Value', 'Previous Value', 'Unit', 'Change'];
    const rows = (report.metrics ?? []).map((m) => [
      `"${m.label.replace(/"/g, '""')}"`,
      m.value,
      m.previousValue ?? '',
      m.unit ?? '',
      `"${(m.changeText ?? '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading report details...</p>;
  }

  if (error || !report) {
    return (
      <div className="space-y-4">
        <Link
          href="/client/reports"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2C43] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Reports
        </Link>
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error ?? 'Report not found or you do not have access to it.'}
        </Card>
      </div>
    );
  }

  const metrics = Array.isArray(report.metrics) ? report.metrics : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/client/reports"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2C43] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Reports
        </Link>

        <div className="flex flex-wrap gap-2">
          {metrics.length > 0 && (
            <Button type="button" variant="secondary" onClick={handleExportCsv} className="text-xs">
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => window.print()} className="text-xs">
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Print / Save PDF
          </Button>
          {report.export_file_path && (
            <Button
              type="button"
              disabled={downloading}
              onClick={handleDownloadAttachment}
              className="text-xs"
            >
              <FileDown className="mr-1.5 h-3.5 w-3.5" />
              {downloading ? 'Preparing...' : 'Download File'}
            </Button>
          )}
        </div>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={report.type === 'MONTHLY' ? 'blue' : 'slate'}>{report.type}</Badge>
          <Badge tone="green">
            {SERVICE_LABELS[report.service_category] ?? report.service_category}
          </Badge>
          {report.report_month && (
            <span className="text-xs font-medium text-slate-500">
              Month: {report.report_month}
            </span>
          )}
        </div>

        <h1 className="text-2xl font-semibold text-slate-900">{report.title}</h1>
        <p className="text-xs text-slate-500">
          {report.projects?.name ?? 'Project'} · Period: {formatDate(report.period_start)} –{' '}
          {formatDate(report.period_end)} · Published {formatDate(report.published_at)}
        </p>

        <div className="pt-2">
          <h2 className="text-sm font-semibold text-slate-800">Executive Summary</h2>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{report.summary}</p>
        </div>

        {report.highlights && (
          <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Key Highlights
            </h2>
            <p className="mt-1 whitespace-pre-line text-sm text-emerald-900">{report.highlights}</p>
          </div>
        )}
      </Card>

      {metrics.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((m) => (
              <Card key={m.key}>
                <p className="text-xs font-medium uppercase text-slate-500">{m.label}</p>
                <p className="mt-2 text-2xl font-bold text-[#0F2C43]">
                  {m.value.toLocaleString()}
                  {m.unit ? <span className="ml-1 text-sm font-normal text-slate-500">{m.unit}</span> : null}
                </p>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {typeof m.previousValue === 'number'
                      ? `Prev: ${m.previousValue.toLocaleString()}`
                      : 'No prior baseline'}
                  </span>
                  {m.changeText && (
                    <span
                      className={`font-semibold ${
                        m.direction === 'up'
                          ? 'text-emerald-700'
                          : m.direction === 'down'
                            ? 'text-rose-600'
                            : 'text-slate-600'
                      }`}
                    >
                      {m.changeText}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Current vs. Previous Period Comparison
            </h2>
            <div className="space-y-4">
              {metrics.map((m) => {
                const prev = typeof m.previousValue === 'number' ? m.previousValue : 0;
                const maxVal = Math.max(m.value, prev, 1);
                const currPct = Math.round((m.value / maxVal) * 100);
                const prevPct = Math.round((prev / maxVal) * 100);
                return (
                  <div key={m.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                      <span>{m.label}</span>
                      <span>
                        {m.value.toLocaleString()}
                        {typeof m.previousValue === 'number'
                          ? ` vs ${m.previousValue.toLocaleString()}`
                          : ''}
                        {m.unit ? ` ${m.unit}` : ''}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-16 text-[11px] text-slate-500">Current</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0F2C43]"
                            style={{ width: `${currPct}%` }}
                          />
                        </div>
                      </div>
                      {typeof m.previousValue === 'number' && (
                        <div className="flex items-center gap-2">
                          <span className="w-16 text-[11px] text-slate-400">Previous</span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-slate-400"
                              style={{ width: `${prevPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
