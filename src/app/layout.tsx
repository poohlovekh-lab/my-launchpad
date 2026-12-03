import type { Metadata } from 'next';
import './globals.css';
import { DemoScenarioProvider } from '@/components/providers/demo-scenario';
import { WalletProvider } from '@/components/providers/wallet';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getBrand } from '@/lib/server/settings';

// Branding is read from durable local settings, so every request renders fresh.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand();
  return {
    title: { default: brand.name, template: `%s · ${brand.name}` },
    description: brand.description,
    applicationName: brand.name,
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const brand = await getBrand();
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <DemoScenarioProvider>
          <WalletProvider>
            <SiteHeader brandName={brand.name} />
            <main id="main" className="mx-auto w-full max-w-7xl px-3 py-6 sm:px-6">
              {children}
            </main>
            <SiteFooter brandName={brand.name} />
          </WalletProvider>
        </DemoScenarioProvider>
      </body>
    </html>
  );
}
