import { PagePlaceholder } from '@/components/ui';
export default function AdminReportsPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Report Builder"
      description="Publish weekly and monthly reports with automatic month-over-month % comparison for all 5 services."
      nextHint="Use REPORT_TEMPLATES from src/lib/types.ts and publishReport() from src/lib/adminQueries.ts."
    />
  );
}
