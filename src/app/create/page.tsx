import type { Metadata } from 'next';
import { PageHeader, Notice } from '@/components/ui/kit';
import { CreateWizard } from '@/components/create/create-wizard';

export const metadata: Metadata = {
  title: 'Create a token',
  description: 'Create a launch on GIWA Sepolia with the reviewed 6.5 WETH graduation policy. DEMO flow.',
};

export default function CreatePage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Creator"
        title="Create a token"
        description="Details and artwork → graduation policy → allocations and releases → review. The 6.5 WETH Standard policy is prefilled; contract fields are not chosen by ordinary creators. Config #6 is blocked and revalidated on resume."
      />
      <Notice tone="info" title="Live creation is gated in this build">
        No approved Config identity and no verified deployment are configured, so live Create is unavailable. The complete DEMO flow below stays usable: files upload for real to local storage, drafts persist, and the review checks are real. No wallet signature is requested until a live path exists.
      </Notice>
      <CreateWizard />
    </div>
  );
}
