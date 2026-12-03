import { NextResponse } from 'next/server';
import { listDrafts, writeJson, type DraftRecord } from '@/lib/server/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_DRAFT_BYTES = 64 * 1024;
const FORBIDDEN_KEYS = ['privatekey', 'secret', 'mnemonic', 'seedphrase', 'password', 'apikey', 'accesstoken', 'authorization', 'signature'];

/**
 * Drafts are non-secret by design. The server refuses a draft that contains a
 * wallet key, seed phrase, provider secret or signature field at any depth.
 */
function findForbiddenKey(value: unknown, path = '$'): string | null {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findForbiddenKey(value[index], `${path}[${index}]`);
      if (found) return found;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const normalised = key.toLowerCase().replace(/[^a-z]/g, '');
      if (FORBIDDEN_KEYS.some((forbidden) => normalised.includes(forbidden))) return `${path}.${key}`;
      const found = findForbiddenKey(child, `${path}.${key}`);
      if (found) return found;
    }
  }
  return null;
}

export async function GET() {
  const drafts = await listDrafts();
  return NextResponse.json(
    { ok: true, drafts, note: 'Local DEMO drafts. No account, no wallet signature, no remote sync.' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_DRAFT_BYTES) {
    return NextResponse.json({ ok: false, code: 'DRAFT_TOO_LARGE', error: 'Drafts are limited to 64 KB.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: 'INVALID_JSON', error: 'Draft body must be JSON.' }, { status: 400 });
  }

  const record = body as { id?: unknown; content?: unknown } | null;
  if (!record || typeof record !== 'object' || record.content === undefined) {
    return NextResponse.json({ ok: false, code: 'INVALID_DRAFT', error: 'Expected { id?, content }.' }, { status: 400 });
  }

  const forbidden = findForbiddenKey(record.content);
  if (forbidden) {
    return NextResponse.json(
      { ok: false, code: 'SECRET_IN_DRAFT', error: `Draft field ${forbidden} looks like a secret. Drafts never store keys, seed phrases or signatures.` },
      { status: 422 },
    );
  }

  const serialised = JSON.stringify(record.content);
  if (serialised.length > MAX_DRAFT_BYTES) {
    return NextResponse.json({ ok: false, code: 'DRAFT_TOO_LARGE', error: 'Drafts are limited to 64 KB.' }, { status: 413 });
  }

  const drafts = await listDrafts();
  const id = typeof record.id === 'string' && /^[a-z0-9-]{3,64}$/i.test(record.id) ? record.id : `draft-${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const existingIndex = drafts.findIndex((entry) => entry.id === id);
  const entry: DraftRecord = {
    id,
    createdAt: existingIndex >= 0 ? drafts[existingIndex]!.createdAt : now,
    updatedAt: now,
    content: record.content,
    status: 'draft',
    owner: 'local-preview',
  };
  const next = existingIndex >= 0 ? drafts.map((draft, index) => (index === existingIndex ? entry : draft)) : [...drafts, entry];
  await writeJson('drafts', next);

  return NextResponse.json(
    {
      ok: true,
      draft: entry,
      note: 'Saved without a wallet signature. Resume revalidates the draft; it does not create a token.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
