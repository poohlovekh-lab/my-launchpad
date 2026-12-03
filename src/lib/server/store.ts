import { mkdir, readFile, rename, writeFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Durable local store for the DEMO stack: settings, drafts, uploaded assets and
 * a lightweight operation journal.
 *
 * Writes never assume a writable project directory. On a read-only filesystem
 * (Vercel and similar), the store falls back to the OS temp directory, and the
 * readiness endpoint reports that the data is ephemeral instead of pretending
 * it is durable. No remote resource is ever provisioned from here.
 */

export type StorageStatus = {
  provider: 'local';
  directory: string;
  writable: boolean;
  durable: boolean;
  note: string;
};

let resolved: Promise<{ dir: string; durable: boolean }> | null = null;

async function canWrite(dir: string): Promise<boolean> {
  try {
    await mkdir(join(dir, 'assets'), { recursive: true });
    await access(dir, constants.W_OK);
    const probe = join(dir, `.write-probe-${process.pid}`);
    await writeFile(probe, 'ok', { encoding: 'utf8', flag: 'w' });
    await access(probe, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

async function resolveDir(): Promise<{ dir: string; durable: boolean }> {
  const configured = process.env.LAUNCHPAD_DATA_DIR?.trim();
  const candidates: { dir: string; durable: boolean }[] = [];
  if (configured) candidates.push({ dir: configured, durable: true });
  candidates.push({ dir: join(process.cwd(), '.data'), durable: true });
  candidates.push({ dir: join(tmpdir(), 'my-launchpad-data'), durable: false });

  for (const candidate of candidates) {
    if (await canWrite(candidate.dir)) return candidate;
  }
  throw new Error('NO_WRITABLE_DATA_DIRECTORY');
}

export async function dataDir(): Promise<{ dir: string; durable: boolean }> {
  if (!resolved) {
    resolved = resolveDir().catch((error) => {
      resolved = null;
      throw error;
    });
  }
  return resolved;
}

export async function storageStatus(): Promise<StorageStatus> {
  try {
    const { dir, durable } = await dataDir();
    return {
      provider: 'local',
      directory: dir,
      writable: true,
      durable,
      note: durable
        ? 'Project-owned local files. Survives reload and restart of the owned stack.'
        : 'Read-only host detected: data is held in the OS temp directory and is EPHEMERAL. Do not use for live token metadata.',
    };
  } catch {
    return {
      provider: 'local',
      directory: 'unavailable',
      writable: false,
      durable: false,
      note: 'No writable data directory. Set LAUNCHPAD_DATA_DIR to a writable path.',
    };
  }
}

export async function readJson<T>(name: string, fallback: T): Promise<T> {
  try {
    const { dir } = await dataDir();
    const raw = await readFile(join(dir, `${name}.json`), 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Atomic: write a temp file in the same directory, then rename over. */
export async function writeJson(name: string, value: unknown): Promise<void> {
  const { dir } = await dataDir();
  const target = join(dir, `${name}.json`);
  const temp = `${target}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await rename(temp, target);
}

export type PersistedBrand = { name: string; tagline: string; description: string };

export type PersistedSettings = {
  version: 1;
  brand: PersistedBrand;
  trading: {
    slippageBps: number;
    deadlineMinutes: number;
    defaultBuyWeth: string;
  };
  updatedAt: string | null;
  updatedBy: 'operator' | 'default' | 'local-preview';
};

export const SETTINGS_LIMITS = {
  nameMax: 48,
  taglineMax: 120,
  descriptionMax: 280,
  slippageMin: 10,
  slippageMax: 500,
  deadlineMin: 1,
  deadlineMax: 120,
} as const;

export type AssetMeta = {
  id: string;
  fileName: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  createdAt: string;
  owner: 'local-preview';
  /** A local asset can never become live token metadata. */
  liveEligible: false;
  url: string;
};

export async function saveAsset(input: {
  bytes: Uint8Array;
  fileName: string;
  mime: string;
  width: number | null;
  height: number | null;
  sha256: string;
}): Promise<AssetMeta> {
  const { dir } = await dataDir();
  const { randomUUID } = await import('node:crypto');
  const id = randomUUID();
  const extension = input.mime === 'image/png' ? 'png' : input.mime === 'image/jpeg' ? 'jpg' : input.mime === 'image/webp' ? 'webp' : 'gif';
  await writeFile(join(dir, 'assets', `${id}.${extension}`), input.bytes);
  const meta: AssetMeta = {
    id,
    fileName: input.fileName.slice(0, 120),
    mime: input.mime,
    bytes: input.bytes.byteLength,
    width: input.width,
    height: input.height,
    sha256: input.sha256,
    createdAt: new Date().toISOString(),
    owner: 'local-preview',
    liveEligible: false,
    url: `/api/storage/asset/${id}`,
  };
  await writeJson(`asset-${id}`, meta);
  return meta;
}

export async function readAssetMeta(id: string): Promise<AssetMeta | null> {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  return readJson<AssetMeta | null>(`asset-${id}`, null);
}

export async function readAssetBytes(meta: AssetMeta): Promise<Uint8Array | null> {
  try {
    const { dir } = await dataDir();
    const extension = meta.mime === 'image/png' ? 'png' : meta.mime === 'image/jpeg' ? 'jpg' : meta.mime === 'image/webp' ? 'webp' : 'gif';
    return new Uint8Array(await readFile(join(dir, 'assets', `${meta.id}.${extension}`)));
  } catch {
    return null;
  }
}

export type DraftRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Never contains a secret, key, signature or wallet credential. */
  content: unknown;
  status: 'draft';
  owner: 'local-preview';
};

export async function listDrafts(): Promise<DraftRecord[]> {
  return readJson<DraftRecord[]>('drafts', []);
}
