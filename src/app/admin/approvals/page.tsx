'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, MessageSquare, Plus } from 'lucide-react';
import {
  createApprovalRequest,
  listApprovals,
  listProjects,
  postAdminComment,
} from '@/lib/adminQueries';
import { ApprovalRequest, Comment, Project } from '@/lib/types';
import { Badge, Button, Card } from '@/components/ui';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

type ProjectRow = Project & { clients?: { id: string; name: string } | null };
type ApprovalRow = ApprovalRequest & {
  clients?: { id: string; name: string } | null;
  projects?: { id: string; name: string } | null;
  comments?: Comment[];
};

export default function AdminApprovalsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);

  const [replyText, setReplyText] = useState<Record<string, string>>({});

  async function load() {
    try {
      setLoading(true);
      const [projData, appData] = await Promise.all([listProjects(), listApprovals()]);
      const pList = (projData ?? []) as ProjectRow[];
      setProjects(pList);
      if (!projectId && pList.length > 0) setProjectId(pList[0].id);
      setApprovals((appData ?? []) as ApprovalRow[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = projects.find((p) => p.id === projectId);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;
    setSaving(true);
    setError(null);
    try {
      await createApprovalRequest({
        client_id: selectedProject.client_id,
        project_id: selectedProject.id,
        service_category: selectedProject.service_category,
        title: title.trim(),
        description: description.trim(),
        external_url: externalUrl.trim() || undefined,
        due_date: dueDate || undefined,
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setDueDate('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create approval request');
    } finally {
      setSaving(false);
    }
  }

  async function handleReply(a: ApprovalRow) {
    const body = (replyText[a.id] ?? '').trim();
    if (!body) return;
    try {
      await postAdminComment({
        client_id: a.client_id,
        project_id: a.project_id,
        approval_request_id: a.id,
        body,
      });
      setReplyText((prev) => ({ ...prev, [a.id]: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Client Approvals</h1>
          <p className="text-sm text-slate-600">
            Send creatives, blogs, or milestones for client approval and review their feedback.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-2">
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'Request Approval'}
        </Button>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-slate-900">New Approval Request</h2>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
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
              <label className="mb-1 block text-xs font-medium text-slate-700">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Approve January Instagram Reel Creative"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Preview / External URL</label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Sending...' : 'Send Request'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading approvals...</p>
      ) : approvals.length === 0 ? (
        <Card className="text-center text-sm text-slate-500">No approval requests yet.</Card>
      ) : (
        <div className="space-y-4">
          {approvals.map((a) => (
            <Card key={a.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{a.title}</h3>
                  <p className="text-xs text-slate-500">
                    {a.clients?.name} · {a.projects?.name} · {SERVICE_LABELS[a.service_category]} · Due:{' '}
                    {formatDate(a.due_date)}
                  </p>
                </div>
                <Badge
                  tone={
                    a.status === 'APPROVED'
                      ? 'green'
                      : a.status === 'CHANGES_REQUESTED'
                      ? 'red'
                      : 'amber'
                  }
                >
                  {a.status}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-slate-700">{a.description}</p>
              {a.external_url && (
                <a
                  href={a.external_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F2C43] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open Preview Link
                </a>
              )}

              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <MessageSquare className="h-3.5 w-3.5" /> Comments ({a.comments?.length ?? 0})
                </p>
                <div className="space-y-2">
                  {(a.comments ?? []).map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <span className="font-semibold text-slate-800">
                        {c.author_name || c.author_role || 'User'}:
                      </span>{' '}
                      <span className="text-slate-700">{c.body}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={replyText[a.id] ?? ''}
                    onChange={(e) => setReplyText((prev) => ({ ...prev, [a.id]: e.target.value }))}
                    placeholder="Write a reply to the client..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleReply(a)}
                    className="px-3 py-1.5 text-xs"
                  >
                    Reply
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
