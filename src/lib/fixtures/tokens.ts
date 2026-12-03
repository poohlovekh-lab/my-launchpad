import type { Address } from 'viem';
import { CHAIN_ID } from '@/config/chain';
import { GRADUATION_PROFILE } from '@/config/graduation';
import type { LaunchToken } from '@/lib/types';

/**
 * FICTIONAL DEMO DATASET.
 *
 * Every token, address, holder count and reserve below is made up for the DEMO
 * preview. Nothing here is an on-chain read, a live launch, a valuation or an
 * approved Config. The addresses are formatted like real ones so routing,
 * copying and truncation behave correctly — they hold no funds.
 *
 * Reserve numbers are raw 18-decimal bigints and are the only source of the
 * displayed price. No floating point touches a token amount.
 */
const SUPPLY = 1_000_000_000n * 10n ** 18n;
const BASE_RESERVE = 700_000_000n * 10n ** 18n;
const SIX_FIVE = GRADUATION_PROFILE.migrationQuoteThresholdRaw;

type Seed = {
  symbol: string;
  name: string;
  description: string;
  token: Address;
  curve: Address;
  creator: Address;
  hue: number;
  mark: string;
  quoteReserve: bigint;
  status: number;
  holders: number;
  trades: number;
  volume: bigint;
  createdAt: string;
  tags: readonly string[];
  pool?: Address;
  threshold?: bigint;
  social?: { website?: string; x?: string; telegram?: string };
  targetNote?: string;
};

const SEEDS: readonly Seed[] = [
  {
    symbol: 'NMBC',
    name: 'Nimbus Compute',
    description: 'Verifiable GPU compute marketplace for research labs and independent model teams.',
    token: '0x36f29131d85b4aeb5be04d84093a8afdff2493ad',
    curve: '0xf8bc54665c8949c23b8c1f38d9dd0da1b3e93f9e',
    creator: '0x089b29901f930b30e91cc5c01e3edb57d8166696',
    hue: 252,
    mark: 'NC',
    quoteReserve: 5_860_000_000_000_000_000n,
    status: 1,
    holders: 1_284,
    trades: 3_402,
    volume: 12_800_000_000_000_000_000n,
    createdAt: '2026-11-12T08:20:00.000Z',
    tags: ['near-graduation', 'trending'],
    social: { website: 'https://nimbus.example', x: 'https://x.com/nimbusdemo' },
    targetNote: 'Closest launch to the 6.5 WETH target in the demo feed.',
  },
  {
    symbol: 'HBRD',
    name: 'Harbor DAO',
    description: 'Treasury and grant programme for coastal restoration projects.',
    token: '0xf6687d406536a69d96c4ee9e0376fcc672d579f4',
    curve: '0xb74eb7b08a5b197911b3be6cdd2f03e6528d82ed',
    creator: '0x406c6eccd5969779ccfe786b7e64ba30d0f0a8f9',
    hue: 192,
    mark: 'HB',
    quoteReserve: 6_900_000_000_000_000_000n,
    status: 3,
    holders: 3_915,
    trades: 9_876,
    volume: 44_100_000_000_000_000_000n,
    createdAt: '2026-10-02T14:05:00.000Z',
    tags: ['graduated'],
    pool: '0xeb41c99196953c1dbf67526e83874066edca69e3',
    social: { website: 'https://harbor.example', telegram: 'https://t.me/harbordemo' },
  },
  {
    symbol: 'KITE',
    name: 'Kite Studio',
    description: 'Collaborative motion-design tools for independent game teams.',
    token: '0xbd3f1ad1aa126144b518111fce8c0707e669d24f',
    curve: '0x456aac02bc9e2bb68fa042ee84f7ee44a1913b04',
    creator: '0x089b29901f930b30e91cc5c01e3edb57d8166696',
    hue: 38,
    mark: 'KT',
    quoteReserve: 420_000_000_000_000_000n,
    status: 0,
    holders: 212,
    trades: 388,
    volume: 910_000_000_000_000_000n,
    createdAt: '2026-11-30T11:42:00.000Z',
    tags: ['new'],
    social: { website: 'https://kite.example' },
  },
  {
    symbol: 'ORBI',
    name: 'Orbi Robotics',
    description: 'Open firmware and parts registry for low-cost warehouse robots.',
    token: '0x39460bdadfab29b951624da99b349029b8561c4f',
    curve: '0xca5a904475d3046fbab2385c8b65d282d018d130',
    creator: '0xdf9ed02c932f5e61f57ea3b79155b3d686348824',
    hue: 278,
    mark: 'OR',
    quoteReserve: 2_100_000_000_000_000_000n,
    status: 1,
    holders: 764,
    trades: 1_540,
    volume: 5_600_000_000_000_000_000n,
    createdAt: '2026-11-19T09:10:00.000Z',
    tags: ['trending'],
  },
  {
    symbol: 'LMNG',
    name: 'Lumen Grid',
    description: 'Peer-to-peer solar settlement for neighbourhood microgrids.',
    token: '0xe0326bc822b14429567744e44106516da224a9e0',
    curve: '0x9df733d74d4ec5402ceeb44919799ed0d149364e',
    creator: '0x251261eeeebb5cf5ec070fa588800619aa484791',
    hue: 48,
    mark: 'LG',
    quoteReserve: 3_400_000_000_000_000_000n,
    status: 1,
    holders: 1_012,
    trades: 2_210,
    volume: 8_400_000_000_000_000_000n,
    createdAt: '2026-11-08T16:30:00.000Z',
    tags: ['trending'],
    social: { website: 'https://lumen.example' },
  },
  {
    symbol: 'SFRN',
    name: 'Saffron Pay',
    description: 'Instant payroll rails for studios that pay contributors across borders.',
    token: '0x08e3604b244761c47b0a062da143a261803dee0e',
    curve: '0x8ea6a20f2d83b2099886ae5e8b1df3728d561031',
    creator: '0x3ffd2f80af6cca56d67cf53ee0f2e89cceb8bb62',
    hue: 22,
    mark: 'SP',
    quoteReserve: 90_000_000_000_000_000n,
    status: 0,
    holders: 64,
    trades: 71,
    volume: 120_000_000_000_000_000n,
    createdAt: '2026-12-02T07:55:00.000Z',
    tags: ['new'],
  },
  {
    symbol: 'PLAO',
    name: 'Paleo Archive',
    description: 'Specimen archive with verifiable provenance for museum collections.',
    token: '0xc0e20b9dd49dd72a7bfbdd47c4230f14c7099464',
    curve: '0xd1355ccc3d14cc47939b502f5a0a6d0c028427bd',
    creator: '0x089b29901f930b30e91cc5c01e3edb57d8166696',
    hue: 152,
    mark: 'PA',
    quoteReserve: SIX_FIVE,
    status: 2,
    holders: 2_048,
    trades: 5_112,
    volume: 19_300_000_000_000_000_000n,
    createdAt: '2026-11-03T13:15:00.000Z',
    tags: ['near-graduation', 'migration-ready'],
    targetNote: 'Threshold reached: ready for the separate migration transaction. Not graduated.',
  },
  {
    symbol: 'TDLF',
    name: 'Tidal Freight',
    description: 'Freight matching and settlement for short-sea shipping operators.',
    token: '0xbc9bcb627c43dfeb383fc7e9a938e887d47919c3',
    curve: '0xc7b6542701f743bf3a22f38057c9e43878927e58',
    creator: '0x781e2fab9bc635ce1794ced450280fca397d39eb',
    hue: 204,
    mark: 'TF',
    quoteReserve: 7_800_000_000_000_000_000n,
    status: 3,
    holders: 2_760,
    trades: 7_004,
    volume: 31_700_000_000_000_000_000n,
    createdAt: '2026-09-21T10:00:00.000Z',
    tags: ['graduated'],
    pool: '0xd4a423e62c8b80b21561761c46459c9327b98fca',
    social: { website: 'https://tidalfreight.example', x: 'https://x.com/tidalfreightdemo' },
  },
  {
    symbol: 'VCTH',
    name: 'Vector Health',
    description: 'Privacy-preserving registry for pre-registered clinical trials.',
    token: '0x536082dd41dd9cd4df75e045936427a398b9b30b',
    curve: '0x2212ec037f64aee0f9808f0f95a0125ff6d801dd',
    creator: '0x8d7e257bc6c5e120393658b0bbbeb8d31fbf1dfd',
    hue: 168,
    mark: 'VH',
    quoteReserve: 1_200_000_000_000_000_000n,
    status: 1,
    holders: 507,
    trades: 901,
    volume: 2_800_000_000_000_000_000n,
    createdAt: '2026-11-22T15:44:00.000Z',
    tags: [],
  },
  {
    symbol: 'FXTL',
    name: 'Foxtail Games',
    description: 'Season-based tactics game with community mod tooling.',
    token: '0x6018f2158c0723ffa0b24f721912022a86ec0bb9',
    curve: '0x32306a59fd76d34bdd8308ce14e765816b2e8620',
    creator: '0x7983203adcdd68912f2f8e3976be53817084ee84',
    hue: 312,
    mark: 'FG',
    quoteReserve: 4_800_000_000_000_000_000n,
    status: 1,
    holders: 1_876,
    trades: 4_610,
    volume: 15_900_000_000_000_000_000n,
    createdAt: '2026-11-05T18:02:00.000Z',
    tags: ['trending', 'near-graduation'],
    social: { website: 'https://foxtail.example', x: 'https://x.com/foxtaildemo' },
  },
  {
    symbol: 'QRTL',
    name: 'Quartz Legal',
    description: 'Reviewed contract templates and dispute playbooks for DAOs.',
    token:	'0x85f282b564ea74ba09f6486500d71bc38c0e616a',
    curve: '0x512a8a21316905103dea0900453581052dd2840b',
    creator: '0x56dc33da658f28a2edbe984f449422aeb004aacb',
    hue: 262,
    mark: 'QL',
    quoteReserve: 600_000_000_000_000_000n,
    status: 0,
    holders: 331,
    trades: 604,
    volume: 1_400_000_000_000_000_000n,
    createdAt: '2026-11-26T12:12:00.000Z',
    tags: [],
  },
  {
    symbol: 'MRDM',
    name: 'Meridian Maps',
    description: 'Offline-first civic mapping toolkit for municipal field teams.',
    token: '0x0cacef21eb986e3a751396b9fa908f24f6b0944c',
    curve: '0x123910c1f07738968433b4e2e6be1abba7bf8d6c',
    creator: '0xa37d52cfd106136ab0688edb2cb8e0d5d99e0426',
    hue: 218,
    mark: 'MM',
    quoteReserve: 5_200_000_000_000_000_000n,
    status: 1,
    holders: 1_402,
    trades: 3_311,
    volume: 10_200_000_000_000_000_000n,
    createdAt: '2026-11-09T08:48:00.000Z',
    tags: ['near-graduation'],
  },
  {
    symbol: 'CRBL',
    name: 'Circuit Bloom',
    description: 'Modular synth hardware with open firmware and patch sharing.',
    token: '0x01b1452711392fe85612210e0b351e9c98343aae',
    curve: '0x88300ac11d1ce700607fdbaf7f030eff5ed47519',
    creator: '0x836b557b1d7cc1303275991680aa031a888adce2',
    hue: 330,
    mark: 'CB',
    quoteReserve: 2_900_000_000_000_000_000n,
    status: 0,
    holders: 689,
    trades: 1_244,
    volume: 4_100_000_000_000_000_000n,
    createdAt: '2026-11-27T20:26:00.000Z',
    tags: ['new'],
  },
  {
    symbol: 'ATLG',
    name: 'Atlas Grain',
    description: 'Commodity traceability for regional mills and cooperatives.',
    token: '0xa34632a8ff10a282e83139171f4fd9e5787fae15',
    curve: '0xe5081e77a3eefeb4c9412aaf14bfd56f448211a7',
    creator: '0xc4571b98a5fb6c55fb18529a37b2e2dc5e9c5cd4',
    hue: 34,
    mark: 'AG',
    quoteReserve: 9_100_000_000_000_000_000n,
    status: 3,
    holders: 4_208,
    trades: 11_930,
    volume: 58_400_000_000_000_000_000n,
    createdAt: '2026-08-30T06:30:00.000Z',
    tags: ['graduated'],
    pool: '0xbe7cd52f51d96bfdb22c42f440dc27ef4da3c5d4',
  },
  {
    symbol: 'SBLE',
    name: 'Sable Type',
    description: 'Variable typeface licensing with on-chain usage records. Legacy launch with its own smaller target.',
    token: '0x3ad6a4e8b15f24c7d6a0f8b34e9c1a7f4520d8be',
    curve: '0x7c14b9a2f638e0d5a4c71b8e93f6d20a5c7b41e9',
    creator: '0x94d047cc8566227de45ad6d20b43635cba5293e7',
    hue: 300,
    mark: 'ST',
    quoteReserve: 61_000_000_000_000_000n,
    status: 2,
    holders: 148,
    trades: 402,
    volume: 780_000_000_000_000_000n,
    createdAt: '2026-10-18T17:35:00.000Z',
    tags: ['own-target'],
    threshold: 50_000_000_000_000_000n,
    targetNote: 'Existing launch: its own 0.05 WETH target is preserved. It is never relabelled as 6.5 WETH.',
  },
];

export const DEMO_TOKENS: readonly LaunchToken[] = SEEDS.map((seed) => ({
  chainId: CHAIN_ID,
  token: seed.token,
  curve: seed.curve,
  creator: seed.creator,
  name: seed.name,
  symbol: seed.symbol,
  description: seed.description,
  image: { hue: seed.hue, mark: seed.mark },
  curveState: {
    configId: 0n,
    baseToken: seed.token,
    quoteToken: '0x0000000000000000000000000000000000000000',
    creator: seed.creator,
    sqrtPrice: 0n,
    status: seed.status,
    baseReserve: BASE_RESERVE,
    quoteReserve: seed.quoteReserve,
    migrationQuoteThreshold: seed.threshold ?? SIX_FIVE,
    migrationBaseThreshold: 0n,
    canonicalPool: seed.pool ?? null,
  },
  holders: seed.holders,
  tradeCount24h: seed.trades,
  volume24hQuoteRaw: seed.volume,
  createdAt: seed.createdAt,
  social: {
    website: seed.social?.website ?? null,
    x: seed.social?.x ?? null,
    telegram: seed.social?.telegram ?? null,
  },
  tags: seed.tags,
  demo: true,
}));

export const DEMO_TOTAL_SUPPLY_RAW = SUPPLY;

export function normaliseAddress(value: string): string {
  return value.trim().toLowerCase();
}

export function findToken(token: string | undefined): LaunchToken | null {
  if (!token) return null;
  const wanted = normaliseAddress(token);
  return DEMO_TOKENS.find((entry) => normaliseAddress(entry.token) === wanted) ?? null;
}

export function findTokenBySymbol(symbol: string): LaunchToken | null {
  const wanted = symbol.trim().toUpperCase();
  return DEMO_TOKENS.find((entry) => entry.symbol === wanted) ?? null;
}

export function isValidChainParam(chainId: string | number): boolean {
  return String(chainId) === String(CHAIN_ID);
}

export function isAddressParam(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value.trim());
}

export function isHashParam(value: string): boolean {
  return /^0x[0-9a-fA-F]{64}$/.test(value.trim());
}

export function tokensCreatedBy(address: string): LaunchToken[] {
  const wanted = normaliseAddress(address);
  return DEMO_TOKENS.filter((entry) => normaliseAddress(entry.creator) === wanted);
}

export const FEATURED_TOKENS: readonly LaunchToken[] = ['NMBC', 'PLAO', 'FXTL', 'HBRD']
  .map((symbol) => findTokenBySymbol(symbol))
  .filter((entry): entry is LaunchToken => entry !== null);
