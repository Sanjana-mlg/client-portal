'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileDown, MessageSquareWarning, Send } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { getStatusTone } from '@/components/client/statusTone';
import {
  getApprovals,
  getSignedFileUrl,
  postClientComment,
  respondToApproval,
} from '@/lib/clientQueries';
import { ApprovalRequest, Comment, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';

interface EnrichedApproval extends ApprovalRequest {
  projects?: { id: string; name: string; service_category: ServiceCategory } | null;
  comments?: Comment[];
}

export default function ClientApprovalsPage() {
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED'
  >('ALL');
  const [approvals, setApprovals] = useState<EnrichedApproval[]>([]);
  const [draftComments, setDraftComments] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await getApprovals(statusFilter === 'ALL' ? undefined : statusFilter);
      setApprovals(rows as EnrichedApproval[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  async function handleDecision(
    item: EnrichedApproval,
    decision: 'APPROVED' | 'CHANGES_REQUESTED'
  ) {
    setBusyId(item.id);
    setError(null);
    try {
      await respondToApproval({
        approvalId: item.id,
        projectId: item.project_id,
        clientId: item.client_id,
        status: decision,
        comment: draftComments[item.id],
      });
      setDraftComments((prev) => ({ ...prev, [item.id]: '' }));
      await loadApprovals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit approval decision.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCommentOnly(item: EnrichedApproval) {
    const body = (draftComments[item.id] ?? '').trim();
    if (!body) return;
    setBusyId(item.id);
    setError(null);
    try {
      await postClientComment({
        clientId: item.client_id,
        projectId: item.project_id,
        approvalRequestId: item.id,
        body,
      });
      setDraftComments((prev) => ({ ...prev, [item.id]: '' }));
      await loadApprovals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleAttachment(item: EnrichedApproval) {
    if (!item.attachment_path) return;
    setDownloadingId(item.id);
    try {
      const url = await getSignedFileUrl(item.attachment_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open attachment.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Approvals &amp; Feedback</h1>
          <p className="text-sm text-slate-600">
            Review deliverables, leave comments, approve items, or request changes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'CHANGES_REQUESTED'] as const).map((s) => (
            <Button
              key={s}
              type="button"
              variant={statusFilter === s ? 'primary' : 'secondary'}
              onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 text-xs"
            >
              {s === 'ALL' ? 'All' : s.replace(/_/g, ' ')}
            </Button>
          ))}
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-700">{error}</Card>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading approval requests...</p>
      ) : approvals.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">No approval requests match this filter.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {approvals.map((item) => {
            const draft = draftComments[item.id] ?? '';
            const comments = item.comments ?? [];
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getStatusTone(item.status)}>
                        {item.status.replace(/_/g, ' ')}
                      </Badge>
                      <Badge tone="blue">
                        {SERVICE_LABELS[item.service_category] ?? item.service_category}
                      </Badge>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
                    <p className="text-xs text-slate-500">
                      {item.projects?.name ?? 'Project'}
                      {item.due_date ? ` · Due ${formatDate(item.due_date)}` : ''}
                      {item.reviewed_at ? ` · Reviewed ${formatDate(item.reviewed_at)}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.external_url && (
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#0F2C43] hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview Link
                      </a>
                    )}
                    {item.attachment_path && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={downloadingId === item.id}
                        onClick={() => handleAttachment(item)}
                        className="px-3 py-1.5 text-xs"
                      >
                        <FileDown className="mr-1.5 h-3.5 w-3.5" />
                        {downloadingId === item.id ? 'Preparing...' : 'View Attachment'}
                      </Button>
                    )}
                  </div>
                </div>

                <p className="whitespace-pre-line text-sm text-slate-700">{item.description}</p>

                {comments.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Discussion
                    </p>
                    {comments.map((c) => (
                      <div key={c.id} className="rounded-md bg-white px-3 py-2 text-xs shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {c.author_name ?? 'User'}{' '}
                            {c.author_role && (
                              <span className="font-normal text-slate-500">({c.author_role})</span>
                            )}
                          </span>
                          <span className="text-slate-400">{formatDate(c.created_at)}</span>
                        </div>
                        <p className="mt-1 text-slate-700">{c.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <textarea
                    rows={2}
                    value={draft}
                    onChange={(e) =>
                      setDraftComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Add feedback, approval notes, or requested changes..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2C43] focus:outline-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isBusy || !draft.trim()}
                      onClick={() => handleCommentOnly(item)}
                      className="text-xs"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      Post Comment Only
                    </Button>

                    {item.status === 'PENDING' && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isBusy}
                          onClick={() => handleDecision(item, 'CHANGES_REQUESTED')}
                          className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                        >
                          <MessageSquareWarning className="mr-1.5 h-3.5 w-3.5" />
                          Request Changes
                        </Button>
                        <Button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDecision(item, 'APPROVED')}
                          className="text-xs"
                        >
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          {isBusy ? 'Saving...' : 'Approve'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
