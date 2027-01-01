import { PagePlaceholder } from '@/components/ui';
export default function AdminClientsPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Clients"
      description="Create and manage client companies and their authorized logins."
      nextHint="Use listClients() and createClient() from src/lib/adminQueries.ts."
    />
  );
}
