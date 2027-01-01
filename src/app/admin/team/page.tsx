import { PagePlaceholder } from '@/components/ui';
export default function AdminTeamPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Team & Assignments"
      description="Manage agency employees and assign them to client projects."
      nextHint="Query profiles where role IN ('ADMIN', 'EMPLOYEE') and project_assignments."
    />
  );
}
