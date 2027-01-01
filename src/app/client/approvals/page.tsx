import { PagePlaceholder } from '@/components/ui';
export default function ClientApprovalsPage() {
  return (
    <PagePlaceholder
      owner="Client"
      title="Approvals & Feedback"
      description="Review creatives/outlines, add comments, approve items, or request changes."
      nextHint="Use getApprovals(), respondToApproval(), and postClientComment() from src/lib/clientQueries.ts."
    />
  );
}
