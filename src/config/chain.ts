/**
 * Chain configuration. GIWA Sepolia is a testnet profile; nothing in this app
 * is a mainnet release or a live deployment qualification.
 */
export const GIWA_SEPOLIA = {
  chainId: 91342,
  chainIdHex: '0x164ce',
  name: 'GIWA Sepolia',
  shortName: 'GIWA',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrl: 'https://sepolia-rpc.giwa.io',
  blockExplorerUrl: 'https://sepolia-explorer.giwa.io',
  testnet: true,
} as const;

export const CHAIN_ID = GIWA_SEPOLIA.chainId;

/** Ammora deployment identity used for Config review (not a live verification). */
export const AMMORA_DEPLOYMENT = {
  sdk: '0.3.9',
  math: '0.3.0',
  generation: 'auto-route',
  sourceCommit: '0f3a73158fa5d86ed9f24ae1b2320e351e0e91e6',
  registry: '0x6d043014972b87406C4757a5f2d655A24e0b0aF9',
  fleet: 'https://docs.ammora.org/ai/launchpad',
} as const;

/** Quote asset for the recommended graduation profile: WETH, 18 decimals. */
export const QUOTE_ASSET = {
  symbol: 'WETH',
  decimals: 18,
  /** Native ETH is wrapped in a separate step; WETH is displayed as WETH. */
  wrapping: 'Native ETH must be wrapped to WETH in a separate transaction.',
} as const;

export const EXPLORER = {
  tx: (hash: string) => `${GIWA_SEPOLIA.blockExplorerUrl}/tx/${hash}`,
  address: (address: string) => `${GIWA_SEPOLIA.blockExplorerUrl}/address/${address}`,
} as const;
