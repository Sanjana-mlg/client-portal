import { PagePlaceholder } from '@/components/ui';
export default function AdminUpdatesPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Daily Updates & Internal Notes"
      description="Publish daily work directly to clients (is_client_visible: true) or save private internal agency notes (false)."
      nextHint="Use postDailyUpdate() from src/lib/adminQueries.ts."
    />
  );
}
