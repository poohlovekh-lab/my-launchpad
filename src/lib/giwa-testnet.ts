import { giwaSepoliaAutoRouteDeployment, giwaSepoliaTokenLockDeployment } from '@ammora-protocol/sdk';
import { createPublicClient, formatEther, http, isAddress, type Address } from 'viem';
import { AMMORA_DEPLOYMENT, GIWA_SEPOLIA } from '@/config/chain';

export type GiwaTestnetStatus = {
  ok: boolean;
  mode: 'testnet-readonly';
  checkedAt: string;
  latencyMs: number;
  chain: {
    expectedId: number;
    actualId: number | null;
    name: string;
    rpcUrl: string;
    blockExplorerUrl: string;
    blockNumber: string | null;
  };
  sdk: {
    version: string;
    mathVersion: string;
    generation: string;
    protocolVersion: number;
    catalogChainId: number;
    tokenLockCatalogLoaded: boolean;
    configRegistry: Address;
    configRegistryDeployed: boolean | null;
    factory: Address;
    factoryDeployed: boolean | null;
  };
  wallet: {
    address: string | null;
    balanceWei: string | null;
    balanceEth: string | null;
  };
  error: string | null;
};

/**
 * Reads live GIWA Sepolia (91342) state using @ammora-protocol/sdk 0.3.9 catalog
 * addresses and viem public RPC. Never falls back to DEMO fixtures on failure.
 */
export async function readGiwaTestnetStatus(walletAddress?: string | null): Promise<GiwaTestnetStatus> {
  const startedAt = Date.now();
  const deployment = giwaSepoliaAutoRouteDeployment;
  const configRegistry = deployment.contracts.launch.configRegistry as Address;
  const factory = deployment.contracts.launch.factory as Address;
  const checkedAt = new Date().toISOString();

  const baseResult: GiwaTestnetStatus = {
    ok: false,
    mode: 'testnet-readonly',
    checkedAt,
    latencyMs: 0,
    chain: {
      expectedId: GIWA_SEPOLIA.chainId,
      actualId: null,
      name: GIWA_SEPOLIA.name,
      rpcUrl: GIWA_SEPOLIA.rpcUrl,
      blockExplorerUrl: GIWA_SEPOLIA.blockExplorerUrl,
      blockNumber: null,
    },
    sdk: {
      version: AMMORA_DEPLOYMENT.sdk,
      mathVersion: AMMORA_DEPLOYMENT.math,
      generation: AMMORA_DEPLOYMENT.generation,
      protocolVersion: deployment.contracts.launch.protocolVersion,
      catalogChainId: deployment.chain.id,
      tokenLockCatalogLoaded: Boolean(giwaSepoliaTokenLockDeployment),
      configRegistry,
      configRegistryDeployed: null,
      factory,
      factoryDeployed: null,
    },
    wallet: {
      address: walletAddress && isAddress(walletAddress) ? walletAddress : null,
      balanceWei: null,
      balanceEth: null,
    },
    error: null,
  };

  try {
    const client = createPublicClient({
      transport: http(GIWA_SEPOLIA.rpcUrl, { timeout: 6000, retryCount: 1 }),
    });

    const [actualId, blockNumber, registryCode, factoryCode, balanceWei] = await Promise.all([
      client.getChainId(),
      client.getBlockNumber(),
      client.getCode({ address: configRegistry }),
      client.getCode({ address: factory }),
      baseResult.wallet.address ? client.getBalance({ address: baseResult.wallet.address as Address }) : Promise.resolve(null),
    ]);

    baseResult.chain.actualId = actualId;
    baseResult.chain.blockNumber = blockNumber.toString();
    baseResult.sdk.configRegistryDeployed = Boolean(registryCode && registryCode !== '0x');
    baseResult.sdk.factoryDeployed = Boolean(factoryCode && factoryCode !== '0x');

    if (balanceWei !== null) {
      baseResult.wallet.balanceWei = balanceWei.toString();
      baseResult.wallet.balanceEth = formatEther(balanceWei);
    }

    baseResult.ok = actualId === GIWA_SEPOLIA.chainId;
    if (!baseResult.ok) {
      baseResult.error = `Unexpected chain ID from RPC: ${actualId} (expected ${GIWA_SEPOLIA.chainId}).`;
    }
  } catch (error) {
    baseResult.error = error instanceof Error ? error.message : 'Failed to query GIWA Sepolia RPC.';
  }

  baseResult.latencyMs = Date.now() - startedAt;
  return baseResult;
}
