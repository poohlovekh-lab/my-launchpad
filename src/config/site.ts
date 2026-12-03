/**
 * Brand configuration — the single file an owner edits to rename the product.
 *
 * These are compile-time defaults. At runtime the same fields can be changed
 * from /operator → Branding (persisted through /api/settings); stored values
 * override this object without a rebuild. Keep every user-visible product name
 * coming from `getBrand()` so both paths stay in sync.
 */
export const siteConfig = {
  name: 'My Launchpad',
  shortName: 'Launchpad',
  tagline: 'Launch, trade and graduate tokens on GIWA Sepolia.',
  description:
    'My Launchpad is an Ammora launchpad application for GIWA Sepolia: discovery, bonding-curve trading, an honest 6.5 WETH graduation policy and creator tooling. DEMO data by default.',
  /** The website UI language is English for the whole surface. */
  language: 'en',
  languageLabel: 'English',
  locale: 'en-US',
  theme: {
    mode: 'light' as const,
    graphite: '#18181B',
    violet: '#6D28D9',
    violetSoft: '#F5F3FF',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F4F5',
    border: '#E4E4E7',
    positive: '#15803D',
    negative: '#B91C1C',
    warning: '#B45309',
  },
  /** Footer links that must exist on every page. */
  legal: {
    termsVersion: 'draft-2026-11-17',
    privacyVersion: 'draft-2026-11-17',
    ownerApproved: false,
  },
  /**
   * A real support channel has not been supplied by the owner. The UI must say
   * so instead of inventing an inbox, a phone number or a chat widget.
   */
  support: {
    label: 'Support channel',
    url: null as string | null,
    email: null as string | null,
    configured: false,
  },
  externalLinks: {
    ammoraDocs: 'https://docs.ammora.org/',
    ammoraAiDocs: 'https://docs.ammora.org/ai/launchpad',
    giwaFaucet: 'https://faucet.giwa.io/',
    exploredChain: 'https://sepolia-explorer.giwa.io/',
    tradingViewLightweight: 'https://tradingview.github.io/lightweight-charts/',
  },
} as const;

export type SiteConfig = typeof siteConfig;

/** Fields the operator may override at runtime. */
export type BrandSettings = {
  name: string;
  tagline: string;
  description: string;
};

export const defaultBrand: BrandSettings = {
  name: siteConfig.name,
  tagline: siteConfig.tagline,
  description: siteConfig.description,
};
