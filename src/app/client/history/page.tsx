import { PagePlaceholder } from '@/components/ui';
export default function ClientHistoryPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Searchable Project History"
      description="Find any past blog, URL, creative, or completed task with 6 filters (date range, service, activity type, employee, status, keyword/URL)."
      nextHint="Use searchProjectHistory(filters) from src/lib/clientQueries.ts."
    />
  );
}
