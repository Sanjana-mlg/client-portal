import { PagePlaceholder } from '@/components/ui';
export default function AdminProjectDetailPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Project Workspace"
      description="Manage tasks, completion percentage, milestones, and deliverables for this project."
      nextHint="Query tasks, milestones, and deliverables filtered by project_id via Supabase."
    />
  );
}
