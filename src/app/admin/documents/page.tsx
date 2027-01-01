import { PagePlaceholder } from '@/components/ui';
export default function AdminDocumentsPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Documents & Deliverables"
      description="Upload PDFs, Excel sheets, images, and attach published blog/SEO/backlink URLs."
      nextHint="Use uploadDeliverableFile() from src/lib/adminQueries.ts."
    />
  );
}
