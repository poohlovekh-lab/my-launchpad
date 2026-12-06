'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useWallet } from '@/components/providers/wallet';
import { GIWA_SEPOLIA } from '@/config/chain';
import type { GiwaTestnetStatus } from '@/lib/giwa-testnet';
import { Badge, KeyValue } from '@/components/ui/kit';

export function GiwaLivePanel() {
  const wallet = useWallet();
  const [data, setData] = useState<GiwaTestnetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = wallet.address ? `?address=${encodeURIComponent(wallet.address)}` : '';
      const response = await fetch(`/api/chain/status${qs}`, { cache: 'no-store' });
      const body = (await response.json()) as GiwaTestnetStatus;
      setData(body);
      if (!response.ok || !body.ok) {
        setError(body.error ?? `RPC status check returned ${response.status}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach /api/chain/status.');
    } finally {
      setLoading(false);
    }
  }, [wallet.address]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity aria-hidden className="h-4 w-4 text-violet-700" />
          <span className="text-[13px] font-semibold">Live GIWA Sepolia RPC &amp; Ammora SDK 0.3.9</span>
          {data?.ok ? (
            <Badge tone="ok">RPC connected · #{data.chain.blockNumber}</Badge>
          ) : loading ? (
            <Badge tone="neutral">Checking RPC…</Badge>
          ) : (
            <Badge tone="danger">RPC unreachable</Badge>
          )}
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh live RPC
        </button>
      </div>

      <p className="text-[11.5px] text-zinc-600">
        This panel queries <span className="font-mono">{GIWA_SEPOLIA.rpcUrl}</span> directly using{' '}
        <span className="font-mono">@ammora-protocol/sdk</span> catalog addresses. It is separate from DEMO sample tokens.
      </p>

      {error && (
        <p className="state-card state-card--error text-[12px]" role="alert">
          {error}
        </p>
      )}

      {data && (
        <KeyValue
          rows={[
            {
              label: 'Chain & block',
              value: data.chain.actualId
                ? `${data.chain.name} (${data.chain.actualId}) · block #${data.chain.blockNumber} (${data.latencyMs}ms)`
                : `${data.chain.name} (expected ${data.chain.expectedId})`,
            },
            {
              label: 'SDK catalog',
              value: `v${data.sdk.version} (Math ${data.sdk.mathVersion}, V${data.sdk.protocolVersion} ${data.sdk.generation})`,
            },
            {
              label: 'ConfigRegistry on-chain',
              value: (
                <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[11.5px]">
                  {data.sdk.configRegistryDeployed ? (
                    <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <XCircle aria-hidden className="h-3.5 w-3.5 text-red-700" />
                  )}
                  <a
                    href={`${data.chain.blockExplorerUrl}/address/${data.sdk.configRegistry}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline underline-offset-2"
                  >
                    {data.sdk.configRegistry}
                  </a>
                </span>
              ),
            },
            {
              label: 'LaunchFactory on-chain',
              value: (
                <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[11.5px]">
                  {data.sdk.factoryDeployed ? (
                    <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <XCircle aria-hidden className="h-3.5 w-3.5 text-red-700" />
                  )}
                  <a
                    href={`${data.chain.blockExplorerUrl}/address/${data.sdk.factory}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline underline-offset-2"
                  >
                    {data.sdk.factory}
                  </a>
                </span>
              ),
            },
            ...(data.wallet.address
              ? [
                  {
                    label: 'Connected wallet ETH',
                    value: data.wallet.balanceEth !== null ? `${data.wallet.balanceEth} ETH (live GIWA Sepolia)` : 'Unavailable',
                  },
                ]
              : []),
          ]}
        />
      )}
    </div>
  );
}
