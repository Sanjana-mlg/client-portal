'use client';

import React, { useState } from 'react';
import { ExternalLink, FileDown, MessageSquare, Send } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { getSignedFileUrl, postClientComment } from '@/lib/clientQueries';
import { ActivityUpdate, Comment, Deliverable, ServiceCategory } from '@/lib/types';
import { formatDate, SERVICE_LABELS } from '@/lib/utils';
import { getStatusTone } from './statusTone';

export interface EnrichedActivityUpdate extends ActivityUpdate {
  projects?: { id: string; name: string; service_category?: ServiceCategory } | null;
  deliverables?: Deliverable[];
  comments?: Comment[];
}

export function ActivityUpdateCard({
  update,
  onCommentAdded,
}: {
  update: EnrichedActivityUpdate;
  onCommentAdded?: (updateId: string, comment: Comment) => void;
}) {
  const [showComments, setShowComments] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const comments = update.comments ?? [];
  const deliverables = update.deliverables ?? [];

  async function handleDownload(doc: Deliverable) {
    if (!doc.storage_path) return;
    setDownloadingId(doc.id);
    try {
      const signedUrl = await getSignedFileUrl(doc.storage_path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open file.');
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await postClientComment({
        clientId: update.client_id,
        projectId: update.project_id,
        activityUpdateId: update.id,
        body: commentBody,
      });
      setCommentBody('');
      onCommentAdded?.(update.id, created as Comment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">
              {SERVICE_LABELS[update.service_category] ?? update.service_category}
            </Badge>
            <Badge tone="slate">{update.activity_type.replace(/_/g, ' ')}</Badge>
            <Badge tone={getStatusTone(update.status)}>{update.status}</Badge>
          </div>
          <h3 className="text-base font-semibold text-slate-900">{update.title}</h3>
          <p className="text-xs text-slate-500">
            {update.projects?.name ?? 'Project'} · By {update.author_name ?? 'WRNXT Team'} ·{' '}
            {formatDate(update.work_date)}
          </p>
        </div>

        {update.external_url && (
          <a
            href={update.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#0F2C43] hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Live URL
          </a>
        )}
      </div>

      <p className="whitespace-pre-line text-sm text-slate-700">{update.description}</p>

      {update.keywords && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500">Keywords:</span>
          {update.keywords
            .split(',')
            .map((kw) => kw.trim())
            .filter(Boolean)
            .map((kw) => (
              <span
                key={kw}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
              >
                {kw}
              </span>
            ))}
        </div>
      )}

      {deliverables.length > 0 && (
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Attached Deliverables
          </p>
          <div className="flex flex-wrap gap-2">
            {deliverables.map((d) =>
              d.kind === 'FILE' && d.storage_path ? (
                <Button
                  key={d.id}
                  type="button"
                  variant="secondary"
                  disabled={downloadingId === d.id}
                  onClick={() => handleDownload(d)}
                  className="px-3 py-1.5 text-xs"
                >
                  <FileDown className="mr-1.5 h-3.5 w-3.5" />
                  {downloadingId === d.id ? 'Preparing...' : d.title}
                </Button>
              ) : (
                <a
                  key={d.id}
                  href={d.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {d.title}
                </a>
              )
            )}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {onCommentAdded && (
        <div className="border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2C43]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
            {showComments ? ' · Hide' : ' · Discuss'}
          </button>

          {showComments && (
            <div className="mt-3 space-y-2.5">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500">No comments yet. Ask a question or leave feedback.</p>
              ) : (
                <div className="space-y-2">
                  {comments.map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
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

              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a comment or question..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#0F2C43] focus:outline-none"
                />
                <Button type="submit" disabled={submitting || !commentBody.trim()} className="px-3 py-1.5 text-xs">
                  <Send className="mr-1 h-3 w-3" />
                  {submitting ? 'Sending...' : 'Send'}
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
