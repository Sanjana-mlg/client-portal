import { PagePlaceholder } from '@/components/ui';
export default function ClientDocumentsPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Documents Library"
      description="All shared PDFs, Excel reports, images, creatives, and live URLs."
      nextHint="Use getDocuments() and getSignedFileUrl(doc.storage_path) from src/lib/clientQueries.ts."
    />
  );
}
