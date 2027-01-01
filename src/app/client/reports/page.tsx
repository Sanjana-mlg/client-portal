import { PagePlaceholder } from '@/components/ui';
export default function ClientReportsPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Weekly & Monthly Reports"
      description="View weekly summaries and detailed monthly performance comparison reports."
      nextHint="Use getReports('MONTHLY' | 'WEEKLY') from src/lib/clientQueries.ts."
    />
  );
}
