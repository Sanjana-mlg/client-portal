import { PagePlaceholder } from '@/components/ui';
export default function ClientReportDetailPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Report Detail & Export"
      description="Display month-over-month metrics visually with charts and PDF/Excel export options."
      nextHint="Query the selected report row from Supabase and render report.metrics[] cards & trend charts."
    />
  );
}
