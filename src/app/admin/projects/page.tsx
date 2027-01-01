import { PagePlaceholder } from '@/components/ui';
export default function AdminProjectsPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Projects"
      description="Manage ongoing and completed projects across SEO, Digital Marketing, Social Media, Web Dev, and Custom Software."
      nextHint="Use listProjects() and createProject() from src/lib/adminQueries.ts."
    />
  );
}
