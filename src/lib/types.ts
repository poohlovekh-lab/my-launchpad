import type { Address } from 'viem';
import type { AmmoraCandleResolution, AmmoraLaunchPhase, AmmoraV4LaunchCurveState } from '@ammora-protocol/sdk';
import type { CHAIN_ID } from '@/config/chain';

/**
 * App-facing domain types.
 *
 * The lifecycle phase and candle resolution are imported *as types* from the
 * pinned Ammora SDK 0.3.9 so the app cannot drift from the SDK vocabulary
 * ("curve" | "migration-ready" | "graduated" | "unknown", "1m"…"1d").
 * The curve projection mirrors `AmmoraV4LaunchCurveState`; a real read adapter
 * maps SDK values into it and only then reaches the UI.
 */
export type LaunchPhase = AmmoraLaunchPhase;
export type CandleResolution = AmmoraCandleResolution;

export type CurveState = Pick<
  AmmoraV4LaunchCurveState,
  | 'configId'
  | 'baseToken'
  | 'quoteToken'
  | 'creator'
  | 'sqrtPrice'
  | 'status'
  | 'baseReserve'
  | 'quoteReserve'
  | 'migrationQuoteThreshold'
  | 'migrationBaseThreshold'
> & {
  /** null until a canonical pool is actually discovered and verified. */
  canonicalPool: Address | null;
};

export type SocialLinks = {
  website: string | null;
  x: string | null;
  telegram: string | null;
};

export type LaunchToken = {
  chainId: typeof CHAIN_ID;
  token: Address;
  curve: Address;
  creator: Address;
  name: string;
  symbol: string;
  description: string;
  /** Locally generated artwork (CSS gradient) — no external image dependency. */
  image: { hue: number; mark: string };
  curveState: CurveState;
  holders: number;
  tradeCount24h: number;
  volume24hQuoteRaw: bigint;
  createdAt: string;
  social: SocialLinks;
  tags: readonly string[];
  /** Every record in this build is fictional DEMO data, clearly labelled. */
  demo: true;
};

export type TradeKind = 'buy' | 'sell';

export type TradeRow = {
  id: string;
  tokenAddress: Address;
  kind: TradeKind;
  wallet: Address;
  amountBaseRaw: bigint;
  amountQuoteRaw: bigint;
  priceQuoteRaw: bigint;
  timestamp: string;
  txHash: string;
};

export type HolderRow = {
  wallet: Address;
  balanceRaw: bigint;
  shareBps: number;
  label: string;
};

export type VestingLock = {
  chainId: typeof CHAIN_ID;
  lock: Address;
  token: Address;
  tokenSymbol: string;
  recipient: Address;
  funder: Address;
  totalRaw: bigint;
  claimedRaw: bigint;
  start: string;
  cliffSeconds: number;
  periodSeconds: number;
  revocable: false;
  demo: true;
};

export type LiquidityPosition = {
  chainId: typeof CHAIN_ID;
  model: 'arl' | 'almm';
  positionKey: string;
  owner: Address;
  pool: Address;
  token0: { symbol: string; amountRaw: bigint };
  token1: { symbol: string; amountRaw: bigint };
  feesQuoteRaw: bigint;
  rangeLabel: string;
  locked: boolean;
  demo: true;
};

export type EarnModule = {
  module: 'vaults' | 'staking' | 'presales' | 'airdrop';
  chainId: typeof CHAIN_ID;
  contract: Address;
  title: string;
  status: 'available' | 'blocked-by-deployment' | 'setup-required';
  reason: string;
  positionNote: string;
};

export type RevenueSource = {
  id: string;
  kind: 'fee-vault' | 'partner' | 'lp' | 'dfs' | 'referral';
  title: string;
  role: string;
  claimableRaw: bigint;
  receivedRaw: bigint;
  payoutNote: string;
  demo: true;
};

export type ActivityRecord = {
  id: string;
  kind: 'trade' | 'launch' | 'liquidity' | 'claim' | 'pending';
  status: 'verified' | 'pending' | 'reverted' | 'unknown' | 'local-only';
  tokenSymbol: string | null;
  tokenAddress: Address | null;
  summary: string;
  txHash: string | null;
  at: string;
  coverage: 'indexed' | 'journal-only' | 'demo';
};

export type DemoScenarioId = 'visitor' | 'holder' | 'creator' | 'recipient' | 'operator' | 'recovery' | 'data-failure';

export type ScenarioAccount = {
  id: DemoScenarioId;
  label: string;
  description: string;
  address: Address;
  /** Role eligibility is valid only inside the DEMO scenario. */
  roles: readonly ('creator' | 'holder' | 'recipient' | 'operator' | 'lp')[];
  highlight: string;
};
