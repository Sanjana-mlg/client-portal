import { ServiceCategory } from './types';

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const SERVICE_LABELS: Record<ServiceCategory, string> = {
  SEO: 'SEO',
  DIGITAL_MARKETING: 'Digital Marketing',
  SOCIAL_MEDIA: 'Social Media',
  WEBSITE_DEVELOPMENT: 'Website Development',
  CUSTOM_SOFTWARE: 'Custom Software',
};

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
