import { NextResponse } from 'next/server';
import { readGiwaTestnetStatus } from '@/lib/giwa-testnet';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address');
  const status = await readGiwaTestnetStatus(address);
  return NextResponse.json(status, {
    status: status.ok ? 200 : 502,
    headers: { 'Cache-Control': 'no-store' },
  });
}
