import { QUOTE_ASSET } from '@/config/chain';

/**
 * Graduation policy — transcribed from docs/sources/ai/launchpad-graduation.json
 * (reviewedAt 2026-11-17). This is a *recommended target*, not a registered
 * on-chain Config: `registeredConfigId: null`.
 *
 * The exact raw target is the single source of truth. Never derive it from a
 * USD rate and never rewrite it from a market cap.
 */
export const GRADUATION_PROFILE = {
  id: 'standard-6-5-weth',
  label: 'Standard target — 6.5 WETH',
  quoteSymbol: QUOTE_ASSET.symbol,
  quoteDecimals: QUOTE_ASSET.decimals,
  targetHuman: '6.5',
  /** net quote reserve on the curve required to migrate */
  migrationQuoteThresholdRaw: 6500000000000000000n,
  metric: 'net quote reserve on the curve',
  recommended: true,
  registeredConfigId: null,
  approvalScope:
    'The owner approved 6.5 WETH as the recommended default graduation target. This approval selects no Config ID, recipient, fee split, supply allocation, LP lock ratio or mainnet deployment.',
  metricExplainer:
    'Measured as the net quote reserve held by the bonding curve. It is not market cap, cumulative trading volume, a native-ETH balance, total user spend including trade fees, or the exact quote amount deposited in the final pool after migration fees.',
} as const;

export type BlockedConfig = {
  chainId: number;
  registry: string;
  configId: string;
  configHash: string;
  status: 'blocked-for-new-launches';
  reason: string;
  evidenceBlock: string;
  evidenceCurve: string;
};

/**
 * Config #6 is quarantined. It is blocked even when the Registry reports it as
 * enabled, and it must never be silently replaced by Config #10 (whose old
 * testnet success does not qualify a different owner policy or this target).
 */
export const BLOCKED_CONFIGS: readonly BlockedConfig[] = [
  {
    chainId: 91342,
    registry: '0x6d043014972b87406C4757a5f2d655A24e0b0aF9',
    configId: '6',
    configHash: '0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667',
    status: 'blocked-for-new-launches',
    reason:
      'Full curve sells total supply without reserving derived graduation base; zero-threshold supply validation misses the nonzero destination requirement.',
    evidenceBlock: '41665456',
    evidenceCurve: '0x5DBf2731BF5F62Db48fF01f71c1cec87A6D49384',
  },
] as const;

/**
 * Tiny quick-graduation presets seen elsewhere. They stay out of the normal
 * recommended path and exist only under an explicitly operator-enabled test
 * profile with a visible test label.
 */
export const TEST_PROFILE_PRESETS = [
  { id: 'test-0-0005-weth', label: 'Test profile — 0.0005 WETH', raw: 500000000000000n },
  { id: 'test-0-05-weth', label: 'Test profile — 0.05 WETH', raw: 50000000000000000n },
] as const;

/** The two example Config IDs that must never be hard-coded as quick defaults. */
export const NON_DEFAULT_EXAMPLE_CONFIGS = { '4': 'example-only', '5': 'example-only' } as const;

/** Values the operator must supply before a live Create can exist. */
export const POLICY_INPUTS_REQUIRED = [
  'Registered Config ID and configHash (chain + registry + configId + configHash)',
  'Recipient addresses: migration partner, fee vault, creator fee recipient',
  'Fee split and protocol/partner fee bps',
  'Total supply and decimals, sale / locked / migration base allocations',
  'Curve segments: start price, terminal price, per-segment quote capacity',
  'Migration fee bps, destination model, range and liquidity',
  'LP lock ratio and locked-base vesting schedule',
] as const;
