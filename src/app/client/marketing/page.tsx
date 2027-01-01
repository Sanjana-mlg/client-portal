'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileDown } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { ActivityUpdateCard, EnrichedActivityUpdate } from '@/components/client/ActivityUpdateCard';
import { getMarketingHub, getSignedFileUrl } from '@/lib/clientQueries';
import { Deliverable, Report, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

interface EnrichedReport extends Report {
  projects?: { id: string; name: string; service_category: ServiceCategory } | null;
}

export default function ClientMarketingPage() {
  const [activities, setActivities] = useState<EnrichedActivityUpdate[]>([]);
  const [creatives, setCreatives] = useState<Deliverable[]>([]);
  const [reports, setReports] = useState<EnrichedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    getMarketingHub()
      .then((data) => {
        setActivities(data.activities as EnrichedActivityUpdate[]);
        setCreatives(data.creatives as Deliverable[]);
        setReports(data.reports as EnrichedReport[]);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load Marketing & Social Hub.')
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleOpenCreative(doc: Deliverable) {
    if (!doc.storage_path) return;
    setDownloadingId(doc.id);
    try {
      const url = await getSignedFileUrl(doc.storage_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open creative file.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Digital Marketing &amp; Social Media
        </h1>
        <p className="text-sm text-slate-600">
          Campaigns, creatives, reels, ad performance, and social media updates.
        </p>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading marketing &amp; social hub...</p>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Creatives &amp; Media Assets ({creatives.length})
              </h2>
              {creatives.length === 0 ? (
                <p className="text-sm text-slate-500">No creatives uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {creatives.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{c.title}</p>
                        <p className="text-xs text-slate-500">
                          {c.category} · {formatDate(c.created_at)}
                        </p>
                      </div>
                      {c.kind === 'FILE' && c.storage_path ? (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={downloadingId === c.id}
                          onClick={() => handleOpenCreative(c)}
                          className="px-3 py-1.5 text-xs"
                        >
                          <FileDown className="mr-1.5 h-3.5 w-3.5" />
                          {downloadingId === c.id ? 'Opening...' : 'Download'}
                        </Button>
                      ) : (
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2C43] hover:underline"
                        >
                          Open <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Campaign &amp; Social Reports ({reports.length})
              </h2>
              {reports.length === 0 ? (
                <p className="text-sm text-slate-500">No marketing or social reports yet.</p>
              ) : (
                <div className="space-y-2">
                  {reports.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone="blue">{r.type}</Badge>
                          <Badge tone="green">
                            {SERVICE_LABELS[r.service_category] ?? r.service_category}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-900">{r.title}</p>
                        <p className="text-xs text-slate-500">
                          {formatDate(r.period_start)} – {formatDate(r.period_end)}
                        </p>
                      </div>
                      <Link
                        href={`/client/reports/${r.id}`}
                        className="shrink-0 text-xs font-medium text-[#0F2C43] hover:underline"
                      >
                        View Report
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Campaign &amp; Social Activity Feed ({activities.length})
            </h2>
            {activities.length === 0 ? (
              <Card>
                <p className="text-sm text-slate-500">No marketing or social updates yet.</p>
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
