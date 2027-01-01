import { PagePlaceholder } from '@/components/ui';
export default function ClientSeoPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="SEO Tracking Hub"
      description="Searchable SEO Activity Centre: published blogs, backlinks, keyword rankings, on-page/technical SEO, and monthly trend chart."
      nextHint="Use getSeoHub(q?) from src/lib/clientQueries.ts."
    />
  );
}
