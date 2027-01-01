import { PagePlaceholder } from '@/components/ui';
export default function AdminApprovalsPage() {
  return (
    <PagePlaceholder
      owner="Admin"
      title="Approvals Queue"
      description="Send social creatives, blog outlines, and milestones for client approval and track feedback."
      nextHint="Use createApprovalRequest() from src/lib/adminQueries.ts."
    />
  );
}
