import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { IMAGE_LIMITS, inspectImage } from '@/lib/server/images';
import { saveAsset, storageStatus } from '@/lib/server/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Best-effort in-process rate limit. Shared per instance, not a global quota. */
const buckets = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_UPLOADS_PER_WINDOW = 12;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_UPLOADS_PER_WINDOW;
}

export async function POST(request: Request) {
  const storage = await storageStatus();
  if (!storage.writable) {
    return NextResponse.json({ ok: false, code: 'STORAGE_NOT_WRITABLE', error: storage.note }, { status: 503 });
  }

  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (rateLimited(clientKey)) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: 'Too many uploads. Wait a minute and retry. No asset was created.' },
      { status: 429 },
    );
  }

  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > IMAGE_LIMITS.maxBytes + 256 * 1024) {
    return NextResponse.json({ ok: false, code: 'TOO_LARGE', error: 'Request exceeds the 2 MB image limit.' }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, code: 'INVALID_FORM', error: 'Expected multipart/form-data with a file field.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, code: 'NO_FILE', error: 'No file was supplied. An image URL alone is not accepted.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const inspection = inspectImage(bytes, file.type);
  if (!inspection.ok) {
    return NextResponse.json({ ok: false, code: 'INVALID_IMAGE', error: inspection.reason }, { status: 422 });
  }

  const digest = createHash('sha256').update(bytes).digest('hex');
  const meta = await saveAsset({
    bytes,
    fileName: file.name || 'upload',
    mime: inspection.mime,
    width: inspection.width,
    height: inspection.height,
    sha256: digest,
  });

  return NextResponse.json(
    {
      ok: true,
      asset: meta,
      liveEligible: false,
      note: 'Saved to project-owned local storage. A local asset is never a live token metadata URI; live publication requires a connected provider with an anonymous readback check.',
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function GET() {
  const storage = await storageStatus();
  return NextResponse.json(
    {
      ok: true,
      provider: 'local',
      storage,
      limits: IMAGE_LIMITS,
      note: 'Upload is a real multipart file drop. No provider account is needed for local DEMO.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
