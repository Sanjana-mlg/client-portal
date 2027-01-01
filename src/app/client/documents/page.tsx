'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, FileDown, Search } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { formatFileSize } from '@/components/client/statusTone';
import { getDocuments, getSignedFileUrl } from '@/lib/clientQueries';
import { Deliverable, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

const CATEGORIES = [
  'ALL',
  'BLOG',
  'SEO_URL',
  'BACKLINK',
  'CREATIVE',
  'REPORT_PDF',
  'REPORT_EXCEL',
  'IMAGE',
  'DOCUMENT',
  'OTHER',
] as const;

interface EnrichedDeliverable extends Deliverable {
  projects?: { id: string; name: string; service_category: ServiceCategory } | null;
}

export default function ClientDocumentsPage() {
  const [category, setCategory] = useState<string>('ALL');
  const [q, setQ] = useState('');
  const [docs, setDocs] = useState<EnrichedDeliverable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getDocuments(category === 'ALL' ? undefined : category)
      .then((rows) => setDocs(rows as EnrichedDeliverable[]))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load documents.'))
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(term) ||
        (d.description ?? '').toLowerCase().includes(term) ||
        (d.projects?.name ?? '').toLowerCase().includes(term)
    );
  }, [docs, q]);

  async function handleDownload(doc: EnrichedDeliverable) {
    if (!doc.storage_path) return;
    setDownloadingId(doc.id);
    try {
      const signedUrl = await getSignedFileUrl(doc.storage_path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate download link.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Documents Library</h1>
          <p className="text-sm text-slate-600">
            All shared PDFs, Excel reports, creatives, documents, and live URLs.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter documents..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0F2C43] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat}
            type="button"
            variant={category === cat ? 'primary' : 'secondary'}
            onClick={() => setCategory(cat)}
            className="px-3 py-1.5 text-xs"
          >
            {cat === 'ALL' ? 'All' : cat.replace(/_/g, ' ')}
          </Button>
        ))}
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading documents...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">No documents or links found in this category.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={doc.kind === 'FILE' ? 'blue' : 'green'}>{doc.kind}</Badge>
                  <Badge tone="slate">{doc.category.replace(/_/g, ' ')}</Badge>
                  {doc.projects?.service_category && (
                    <span className="text-xs text-slate-500">
                      {SERVICE_LABELS[doc.projects.service_category] ?? doc.projects.service_category}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-semibold text-slate-900">{doc.title}</h2>
                {doc.description && <p className="text-xs text-slate-600">{doc.description}</p>}
                <p className="text-xs text-slate-400">
                  {doc.projects?.name ?? 'Project'} · {formatDate(doc.created_at)}
                  {doc.kind === 'FILE' ? ` · ${formatFileSize(doc.file_size)}` : ''}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-3">
                {doc.kind === 'FILE' && doc.storage_path ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={downloadingId === doc.id}
                    onClick={() => handleDownload(doc)}
                    className="w-full text-xs"
                  >
                    <FileDown className="mr-1.5 h-3.5 w-3.5" />
                    {downloadingId === doc.id ? 'Generating secure link...' : 'Download File'}
                  </Button>
                ) : (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open External Link
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
