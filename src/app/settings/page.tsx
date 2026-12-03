import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/kit';
import { PreferencesForm } from '@/components/settings/preferences-form';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Preferences"
        title="My settings"
        description="Interface, trading defaults, wallet controls and local data. Local preferences, public profile metadata and on-chain immutable policy are three different scopes and are labelled as such."
      />
      <PreferencesForm />
    </div>
  );
}
