export type BadgeTone = 'slate' | 'blue' | 'green' | 'amber' | 'red';

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  COMPLETED: 'green',
  DONE: 'green',
  APPROVED: 'green',
  ACTIVE: 'green',
  ONGOING: 'blue',
  IN_PROGRESS: 'blue',
  IN_REVIEW: 'amber',
  PENDING: 'amber',
  UPCOMING: 'slate',
  TODO: 'slate',
  ON_HOLD: 'amber',
  CHANGES_REQUESTED: 'red',
  HIGH: 'red',
  MEDIUM: 'amber',
  LOW: 'slate',
};

/** Maps any status or priority string to a consistent UI Badge tone. */
export function getStatusTone(value?: string | null): BadgeTone {
  if (!value) return 'slate';
  return STATUS_TONE_MAP[value] ?? 'slate';
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
