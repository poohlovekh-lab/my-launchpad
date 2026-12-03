export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Public, uncached liveness marker used by scripts/start-local.mjs.
 * It returns only a temporary preview marker — never environment values,
 * credentials, paths or deployment details.
 */
export async function GET() {
  return Response.json(
    { status: 'ok', startId: process.env.AMMORA_START_ID ?? null, mode: process.env.NEXT_PUBLIC_LAUNCHPAD_MODE ?? 'demo' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
