'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Link2, Upload } from 'lucide-react';
import {
  addDeliverableLink,
  getDeliverableSignedUrl,
  listDeliverables,
  listProjects,
  uploadDeliverableFile,
} from '@/lib/adminQueries';
import { Deliverable, Project } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate } from '@/lib/utils';

type ProjectRow = Project & { clients?: { id: string; name: string } | null };
type DeliverableRow = Deliverable & {
  clients?: { id: string; name: string } | null;
  projects?: { id: string; name: string } | null;
};

const CATEGORIES = [
  'BLOG',
  'SEO_URL',
  'BACKLINK',
  'CREATIVE',
  'REPORT_PDF',
  'REPORT_EXCEL',
  'IMAGE',
  'DOCUMENT',
  'OTHER',
];

export default function AdminDocumentsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [items, setItems] = useState<DeliverableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<'NONE' | 'FILE' | 'LINK'>('NONE');
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('DOCUMENT');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const [projData, delivData] = await Promise.all([listProjects(), listDeliverables()]);
      const pList = (projData ?? []) as ProjectRow[];
      setProjects(pList);
      if (!projectId && pList.length > 0) setProjectId(pList[0].id);
      setItems((delivData ?? []) as DeliverableRow[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deliverables');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = projects.find((p) => p.id === projectId);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === 'FILE') {
        if (!file) throw new Error('Please choose a file to upload.');
        await uploadDeliverableFile({
          file,
          clientId: selectedProject.client_id,
          projectId: selectedProject.id,
          title: title.trim(),
          category,
          description: description.trim() || undefined,
          isClientVisible: isVisible,
        });
      } else if (mode === 'LINK') {
        await addDeliverableLink({
          client_id: selectedProject.client_id,
          project_id: selectedProject.id,
          title: title.trim(),
          category,
          url: url.trim(),
          description: description.trim() || undefined,
          is_client_visible: isVisible,
        });
      }
      setTitle('');
      setDescription('');
      setUrl('');
      setFile(null);
      setMode('NONE');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save deliverable');
    } finally {
      setSaving(false);
    }
  }

  async function openFile(storagePath: string) {
    try {
      const signed = await getDeliverableSignedUrl(storagePath);
      window.open(signed, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open file');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Documents & Links</h1>
          <p className="text-sm text-slate-600">
            Upload PDFs, Excel reports, images, or attach published blog & SEO URLs.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={mode === 'FILE' ? 'primary' : 'secondary'}
            onClick={() => setMode(mode === 'FILE' ? 'NONE' : 'FILE')}
            className="gap-2"
          >
            <Upload className="h-4 w-4" /> Upload File
          </Button>
          <Button
            variant={mode === 'LINK' ? 'primary' : 'secondary'}
            onClick={() => setMode(mode === 'LINK' ? 'NONE' : 'LINK')}
            className="gap-2"
          >
            <Link2 className="h-4 w-4" /> Add URL
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {mode !== 'NONE' && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            {mode === 'FILE' ? 'Upload Deliverable File' : 'Add Published URL'}
          </h2>
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.clients?.name} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="December SEO Report.pdf or Published Blog URL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {mode === 'FILE' ? (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">File *</label>
                <input
                  type="file"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">URL *</label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/blog/post"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="deliv-visible"
                type="checkbox"
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <label htmlFor="deliv-visible" className="text-sm text-slate-700">
                Visible to client
              </label>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setMode('NONE')}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Deliverable'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading documents...</p>
      ) : items.length === 0 ? (
        <Card className="text-center text-sm text-slate-500">No files or links uploaded yet.</Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((d) => (
            <Card key={d.id} className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F2C43]/10 text-[#0F2C43]">
                  {d.kind === 'FILE' ? <FileText className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{d.title}</p>
                  <p className="text-xs text-slate-500">
                    {d.clients?.name} · {d.projects?.name} · {formatDate(d.created_at)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone="blue">{d.category}</Badge>
                    <Badge tone={d.is_client_visible ? 'green' : 'amber'}>
                      {d.is_client_visible ? 'Client Visible' : 'Internal'}
                    </Badge>
                  </div>
                </div>
              </div>
              {d.kind === 'FILE' && d.storage_path ? (
                <button
                  onClick={() => openFile(d.storage_path!)}
                  className="shrink-0 text-xs font-medium text-[#0F2C43] hover:underline"
                >
                  Open
                </button>
              ) : (
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#0F2C43] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Visit
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
