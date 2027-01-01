import { PagePlaceholder } from '@/components/ui';
export default function ClientDevelopmentPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Website Dev & Custom Software"
      description="Development progress, completed features, pending tasks, testing, and releases."
      nextHint="Use getDevelopmentHub() from src/lib/clientQueries.ts."
    />
  );
}
