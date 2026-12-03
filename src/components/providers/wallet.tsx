'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { GIWA_SEPOLIA } from '@/config/chain';

/**
 * Minimal EIP-1193 client with EIP-6963 discovery.
 *
 * Rules enforced here:
 *  - no account request before an explicit user action;
 *  - accountsChanged / chainChanged / disconnect are handled;
 *  - a wrong network is a state, not a silent switch;
 *  - nothing is persisted except the chosen provider's rdns.
 * No private key, seed phrase or signature is ever requested by this module.
 */

type Eip1193Provider = {
  request: (args: { method: string; params?: readonly unknown[] | object }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
};

type ProviderInfo = { uuid: string; name: string; icon?: string; rdns: string };

type WalletStatus = 'disconnected' | 'connecting' | 'connected' | 'wrong-network' | 'error';

type WalletState = {
  status: WalletStatus;
  address: string | null;
  chainId: number | null;
  providerName: string | null;
  error: string | null;
  providers: ProviderInfo[];
  canSwitch: boolean;
};

type WalletContextValue = WalletState & {
  connect: (rdns?: string) => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
  clearError: () => void;
};

const WalletContext = createContext<WalletContextValue | null>(null);

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

const CHAIN_ID_HEX = GIWA_SEPOLIA.chainIdHex;
const STORAGE_KEY = 'my-launchpad:wallet-provider';

function toNumberChain(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = value.startsWith('0x') ? Number.parseInt(value, 16) : Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    status: 'disconnected',
    address: null,
    chainId: null,
    providerName: null,
    error: null,
    providers: [],
    canSwitch: false,
  });
  const providerRef = useRef<Eip1193Provider | null>(null);
  const detachRef = useRef<(() => void) | null>(null);
  const discoveredRef = useRef(new Map<string, Eip1193Provider>());

  // EIP-6963 discovery + EIP-1193 fallback.
  useEffect(() => {
    const found = new Map<string, { info: ProviderInfo; provider: Eip1193Provider }>();

    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<{ info?: ProviderInfo; provider?: Eip1193Provider }>).detail;
      if (!detail?.info || !detail.provider) return;
      found.set(detail.info.rdns, { info: detail.info, provider: detail.provider });
      discoveredRef.current.set(detail.info.rdns, detail.provider);
      setState((current) => ({ ...current, providers: Array.from(found.values()).map((entry) => entry.info) }));
    };

    window.addEventListener('eip6963:announceProvider', onAnnounce as EventListener);
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    if (window.ethereum && found.size === 0) {
      const fallback: ProviderInfo = { uuid: 'injected', name: 'Browser wallet', rdns: 'injected' };
      found.set('injected', { info: fallback, provider: window.ethereum });
      discoveredRef.current.set('injected', window.ethereum);
      setState((current) => ({ ...current, providers: [fallback] }));
    }

    return () => {
      window.removeEventListener('eip6963:announceProvider', onAnnounce as EventListener);
    };
  }, []);

  const attachProvider = useCallback((provider: Eip1193Provider, name: string) => {
    detachRef.current?.();
    providerRef.current = provider;

    const handleAccounts = (...args: unknown[]) => {
      const accounts = Array.isArray(args[0]) ? (args[0] as string[]) : [];
      const first = accounts[0] ?? null;
      setState((current) => {
        if (!first) {
          return { ...current, status: 'disconnected', address: null, providerName: null, canSwitch: false };
        }
        return { ...current, address: first, status: current.chainId === GIWA_SEPOLIA.chainId ? 'connected' : 'wrong-network' };
      });
    };

    const handleChain = (...args: unknown[]) => {
      const chainId = toNumberChain(args[0]);
      setState((current) => ({
        ...current,
        chainId,
        status: current.address ? (chainId === GIWA_SEPOLIA.chainId ? 'connected' : 'wrong-network') : 'disconnected',
        canSwitch: chainId !== GIWA_SEPOLIA.chainId,
      }));
    };

    const handleDisconnect = () => {
      providerRef.current = null;
      setState((current) => ({ ...current, status: 'disconnected', address: null, chainId: null, providerName: null, canSwitch: false }));
    };

    provider.on?.('accountsChanged', handleAccounts);
    provider.on?.('chainChanged', handleChain);
    provider.on?.('disconnect', handleDisconnect);

    detachRef.current = () => {
      provider.removeListener?.('accountsChanged', handleAccounts);
      provider.removeListener?.('chainChanged', handleChain);
      provider.removeListener?.('disconnect', handleDisconnect);
    };

    setState((current) => ({ ...current, providerName: name }));
  }, []);

  const connect = useCallback(
    async (rdns?: string) => {
      setState((current) => ({ ...current, status: 'connecting', error: null }));
      try {
        let provider: Eip1193Provider | null = null;
        const selected = rdns ? discoveredRef.current.get(rdns) : undefined;
        const name = (rdns && state.providers.find((entry) => entry.rdns === rdns)?.name) || 'Browser wallet';

        provider = selected ?? window.ethereum ?? null;

        if (!provider) {
          setState((current) => ({
            ...current,
            status: 'error',
            error:
              'No browser wallet was detected. Install or unlock an EIP-6963 wallet, or continue in DEMO mode — every DEMO scenario works without one.',
          }));
          return;
        }

        const accounts = (await provider.request({ method: 'eth_requestAccounts' })) as string[];
        const address = Array.isArray(accounts) && accounts[0] ? accounts[0] : null;
        if (!address) {
          setState((current) => ({ ...current, status: 'error', error: 'The wallet returned no account.' }));
          return;
        }
        attachProvider(provider, name);
        const chain = toNumberChain(await provider.request({ method: 'eth_chainId' }));
        try {
          window.localStorage.setItem(STORAGE_KEY, rdns ?? 'injected');
        } catch {
          // ignore
        }
        setState((current) => ({
          ...current,
          address,
          chainId: chain,
          status: chain === GIWA_SEPOLIA.chainId ? 'connected' : 'wrong-network',
          canSwitch: chain !== GIWA_SEPOLIA.chainId,
          error: null,
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const rejected = /reject|denied|cancel/i.test(message);
        setState((current) => ({
          ...current,
          status: 'error',
          error: rejected
            ? 'The connection request was rejected in the wallet. Nothing was sent.'
            : `The wallet could not connect: ${message}`,
        }));
      }
    },
    [attachProvider, state.providers],
  );

  const switchNetwork = useCallback(async () => {
    const provider = providerRef.current;
    if (!provider) {
      setState((current) => ({ ...current, status: 'error', error: 'Connect a wallet before switching networks.' }));
      return;
    }
    try {
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_ID_HEX }] });
      const chain = toNumberChain(await provider.request({ method: 'eth_chainId' }));
      setState((current) => ({ ...current, chainId: chain, status: chain === GIWA_SEPOLIA.chainId ? 'connected' : 'wrong-network', canSwitch: chain !== GIWA_SEPOLIA.chainId, error: null }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/4902|unrecognized|not added|unknown chain/i.test(message)) {
        try {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: CHAIN_ID_HEX,
                chainName: GIWA_SEPOLIA.name,
                nativeCurrency: GIWA_SEPOLIA.nativeCurrency,
                rpcUrls: [GIWA_SEPOLIA.rpcUrl],
                blockExplorerUrls: [GIWA_SEPOLIA.blockExplorerUrl],
              },
            ],
          });
          const chain = toNumberChain(await provider.request({ method: 'eth_chainId' }));
          setState((current) => ({
            ...current,
            chainId: chain,
            status: chain === GIWA_SEPOLIA.chainId ? 'connected' : 'wrong-network',
            canSwitch: chain !== GIWA_SEPOLIA.chainId,
            error: null,
          }));
          return;
        } catch (addError) {
          setState((current) => ({
            ...current,
            status: 'error',
            error: `Adding ${GIWA_SEPOLIA.name} was rejected: ${addError instanceof Error ? addError.message : String(addError)}`,
          }));
          return;
        }
      }
      setState((current) => ({ ...current, status: 'error', error: `Network switch failed: ${message}` }));
    }
  }, []);

  const disconnect = useCallback(() => {
    detachRef.current?.();
    detachRef.current = null;
    providerRef.current = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState((current) => ({ ...current, status: 'disconnected', address: null, chainId: null, providerName: null, canSwitch: false, error: null }));
  }, []);

  const clearError = useCallback(() => setState((current) => ({ ...current, error: null })), []);

  const value = useMemo<WalletContextValue>(() => ({ ...state, connect, disconnect, switchNetwork, clearError }), [state, connect, disconnect, switchNetwork, clearError]);

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet must be used inside WalletProvider');
  return context;
}

export function walletStatusLabel(status: WalletStatus): string {
  switch (status) {
    case 'connecting':
      return 'Connecting…';
    case 'connected':
      return 'Connected';
    case 'wrong-network':
      return 'Wrong network';
    case 'error':
      return 'Wallet error';
    default:
      return 'Not connected';
  }
}
