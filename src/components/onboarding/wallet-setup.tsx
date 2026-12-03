'use client';

import { useWallet } from '@/components/providers/wallet';
import { GIWA_SEPOLIA } from '@/config/chain';
import { ConnectButton } from '@/components/account/account-gate';
import { Badge } from '@/components/ui/kit';

export function WalletSetup() {
  const wallet = useWallet();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={wallet.status === 'connected' ? 'ok' : wallet.status === 'wrong-network' ? 'warn' : 'neutral'}>
          {wallet.status === 'connected' ? 'Connected' : wallet.status === 'wrong-network' ? 'Wrong network' : wallet.status === 'connecting' ? 'Connecting…' : 'Not connected'}
        </Badge>
        {wallet.address && <span className="break-all font-mono text-[12px]">{wallet.address}</span>}
        {wallet.chainId && <span className="text-[11.5px] text-zinc-500">chain {wallet.chainId}</span>}
      </div>

      <div className="flex flex-wrap gap-2">
        {!wallet.address ? (
          <ConnectButton />
        ) : (
          <>
            <button type="button" className="btn btn--primary" onClick={() => void wallet.switchNetwork()}>
              Switch to {GIWA_SEPOLIA.name}
            </button>
            <button type="button" className="btn btn--secondary" onClick={wallet.disconnect}>
              Disconnect
            </button>
          </>
        )}
      </div>

      {wallet.providers.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {wallet.providers.map((provider) => (
            <button key={provider.rdns} type="button" className="chip" onClick={() => void wallet.connect(provider.rdns)}>
              {provider.name}
            </button>
          ))}
        </div>
      )}

      {wallet.error && (
        <p className="state-card state-card--error text-[12px]" role="alert">
          {wallet.error}
        </p>
      )}

      {wallet.status === 'wrong-network' && (
        <p className="text-[11.5px] text-amber-700">
          The wallet is on another chain. Reads below are for {GIWA_SEPOLIA.name} only; a write will not be requested until the network matches.
        </p>
      )}
    </div>
  );
}
