import { readAssetBytes, readAssetMeta } from '@/lib/server/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Anonymous readback for a locally stored asset. Content type comes from the
 * stored metadata (which came from real byte inspection), never from the URL.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = await readAssetMeta(id);
  if (!meta) {
    return Response.json({ ok: false, code: 'ASSET_NOT_FOUND', error: 'No local asset with that id.' }, { status: 404 });
  }
  const bytes = await readAssetBytes(meta);
  if (!bytes) {
    return Response.json({ ok: false, code: 'ASSET_MISSING', error: 'Metadata exists but the stored bytes are gone.' }, { status: 410 });
  }
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': meta.mime,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'X-Asset-Sha256': meta.sha256,
    },
  });
}
