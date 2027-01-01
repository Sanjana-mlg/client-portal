import { PagePlaceholder } from '@/components/ui';
export default function ClientUpdatesPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Daily Updates"
      description="Chronological feed of published work completed each day by the WRNXT team."
      nextHint="Use searchProjectHistory() from src/lib/clientQueries.ts."
    />
  );
}
