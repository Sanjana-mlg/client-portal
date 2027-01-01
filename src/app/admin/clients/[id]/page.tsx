import { PagePlaceholder } from '@/components/ui';
export default function AdminClientDetailPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Client Detail"
      description="View this client's projects, contacts, and portal user logins."
      nextHint="Query projects with listProjects(clientId) and profiles matching client_id."
    />
  );
}
