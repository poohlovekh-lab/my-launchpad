import { NextResponse } from 'next/server';
import { GIWA_SEPOLIA } from '@/config/chain';
import { GRADUATION_PROFILE } from '@/config/graduation';
import { checkOperator, deploymentBlockedReason } from '@/lib/server/operator';
import { storageStatus } from '@/lib/server/store';
import { readGiwaTestnetStatus } from '@/lib/giwa-testnet';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Check = { id: string; label: string; status: 'ready' | 'missing' | 'blocked'; detail: string; secretFree: true };

/**
 * Deployment readiness. This endpoint never provisions anything and never
 * returns a credential value — only whether it exists.
 */
export async function GET() {
  const [storage, giwa] = await Promise.all([storageStatus(), readGiwaTestnetStatus()]);
  const hasOperatorToken = Boolean(process.env.OPERATOR_TOKEN?.trim());
  const provider = (process.env.MEDIA_PROVIDER ?? 'local').trim();
  const mode = process.env.NEXT_PUBLIC_LAUNCHPAD_MODE === 'live' ? 'live' : 'demo';

  const checks: Check[] = [
    {
      id: 'mode',
      label: 'Application mode',
      status: mode === 'live' ? 'ready' : 'blocked',
      detail:
        mode === 'live'
          ? 'live mode requested — still requires a verified deployment and an approved Config.'
          : 'DEMO mode. Live Create and deployment are unavailable by design.',
      secretFree: true,
    },
    {
      id: 'storage',
      label: 'Durable local storage',
      status: storage.writable ? (storage.durable ? 'ready' : 'missing') : 'missing',
      detail: storage.note,
      secretFree: true,
    },
    {
      id: 'media-provider',
      label: 'Media storage provider',
      status: provider === 'local' ? 'missing' : 'blocked',
      detail:
        provider === 'local'
          ? 'Local demo storage only. Live publication needs Cloudinary, Supabase Storage or Pinata connected and read back anonymously.'
          : `${provider} selected, but this build contains no verified adapter for it. Status stays BLOCKED until a real upload + readback passes.`,
      secretFree: true,
    },
    {
      id: 'operator-auth',
      label: 'Operator authentication',
      status: hasOperatorToken ? 'ready' : 'missing',
      detail: hasOperatorToken
        ? 'OPERATOR_TOKEN is present on the server. Value is never returned.'
        : 'OPERATOR_TOKEN is not set. Every operator mutation is denied.',
      secretFree: true,
    },
    {
      id: 'graduation-config',
      label: 'Approved graduation Config',
      status: 'blocked',
      detail: `${GRADUATION_PROFILE.label} is a recommended target only (registeredConfigId: ${String(GRADUATION_PROFILE.registeredConfigId)}). No approved Config identity, recipient or fee split is configured. Config #6 is quarantined.`,
      secretFree: true,
    },
    {
      id: 'sdk-deployment',
      label: 'Verified Ammora deployment',
      status: 'blocked',
      detail: giwa.ok
        ? `SDK ${giwa.sdk.version} catalog (GIWA Sepolia ${giwa.chain.actualId}, block #${giwa.chain.blockNumber}) & ConfigRegistry/Factory on-chain bytecode verified via live RPC. Live writes remain blocked until an approved graduation Config and role qualification are completed.`
        : `SDK ${giwa.sdk.version} catalog loaded, but live GIWA Sepolia RPC check failed (${giwa.error ?? 'unreachable'}).`,
      secretFree: true,
    },
    {
      id: 'chain',
      label: 'Target chain',
      status: giwa.ok ? 'ready' : 'blocked',
      detail: giwa.ok
        ? `${GIWA_SEPOLIA.name} (${GIWA_SEPOLIA.chainId}) RPC live at block #${giwa.chain.blockNumber} (${giwa.latencyMs}ms) — testnet profile, not a mainnet release.`
        : `${GIWA_SEPOLIA.name} (${GIWA_SEPOLIA.chainId}) — RPC check failed: ${giwa.error ?? 'unreachable'}.`,
      secretFree: true,
    },
  ];

  const blockers = checks.filter((check) => check.status !== 'ready');

  return NextResponse.json(
    {
      ok: true,
      mode,
      target: { provider: process.env.DEPLOY_TARGET ?? 'vercel', project: process.env.DEPLOY_PROJECT_NAME ?? 'my-launchpad' },
      storage,
      checks,
      canDeploy: blockers.length === 0,
      blockers: blockers.map((check) => check.id),
      reason: blockers.length === 0 ? 'All readiness checks pass.' : deploymentBlockedReason(),
      costs: 'No cost has been quoted. A deployment may create paid provider resources; the owner must approve them explicitly.',
      rollback: 'No deployment exists, so there is nothing to roll back yet. A future Deploy must persist the job id and resource ids before reporting success.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Any attempt to deploy from the app is refused with the real reason. */
export async function POST(request: Request) {
  const decision = checkOperator(request);
  if (!decision.allowed) {
    return NextResponse.json({ ok: false, code: decision.code, error: decision.reason }, { status: 403 });
  }
  return NextResponse.json(
    {
      ok: false,
      code: 'DEPLOYMENT_NOT_IMPLEMENTED',
      error:
        'No deployment provider workflow is configured in this build. Refusing rather than simulating a deploy. Connect a provider, quote costs and review the target before enabling this action.',
    },
    { status: 409 },
  );
}
