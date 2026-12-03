/**
 * Server-side checks: real byte inspection and durable local storage.
 * Run through `npm run test:domain` (see test/run.cjs).
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const results: string[] = [];
const check = (name: string, ok: boolean, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);

function pngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(64);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

void (async () => {
  const dir = await mkdtemp(join(tmpdir(), 'my-launchpad-test-'));
  process.env.LAUNCHPAD_DATA_DIR = dir;

  const { inspectImage } = await import('@/lib/server/images');
  const { readAssetBytes, readAssetMeta, readJson, saveAsset, storageStatus, writeJson } = await import('@/lib/server/store');

  /* Image inspection -------------------------------------------------------- */
  const goodPng = inspectImage(pngBytes(512, 512), 'image/png');
  check('valid PNG accepted with dimensions', goodPng.ok && goodPng.width === 512 && goodPng.height === 512, JSON.stringify(goodPng));

  const mismatch = inspectImage(pngBytes(512, 512), 'image/jpeg');
  check('declared/actual MIME mismatch rejected', !mismatch.ok);

  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  check('SVG payload rejected by bytes', !inspectImage(svg, 'image/png').ok);

  const html = new TextEncoder().encode('<!doctype html><html><body>hi</body></html>');
  check('HTML payload rejected by bytes', !inspectImage(html, 'image/png').ok);

  const tinyPng = inspectImage(pngBytes(5, 5), 'image/png');
  check('undersized dimensions rejected', !tinyPng.ok);

  const hugePng = inspectImage(pngBytes(9000, 100), 'image/png');
  check('oversized dimensions rejected', !hugePng.ok);

  check('unrecognised bytes rejected', !inspectImage(new Uint8Array(64).fill(7), 'application/octet-stream').ok);

  /* Storage round-trip ------------------------------------------------------ */
  const status = await storageStatus();
  check('storage is writable in a temp directory', status.writable && status.durable, status.directory);

  const meta = await saveAsset({ bytes: pngBytes(300, 200), fileName: 'logo.png', mime: 'image/png', width: 300, height: 200, sha256: 'a'.repeat(64) });
  check('asset saved with stable id + url', /^[a-f0-9-]{36}$/.test(meta.id) && meta.url === `/api/storage/asset/${meta.id}`, meta.url);

  const readMeta = await readAssetMeta(meta.id);
  const readBytes = readMeta ? await readAssetBytes(readMeta) : null;
  check('asset metadata and bytes read back', readMeta?.sha256 === meta.sha256 && readBytes?.byteLength === 64);

  check('path traversal id rejected', (await readAssetMeta('../../etc/passwd')) === null);
  check('unknown id returns null', (await readAssetMeta('00000000-0000-0000-0000-000000000000')) === null);

  await writeJson('roundtrip', { ok: true, value: 42 });
  const readBack = await readJson<{ ok: boolean; value: number }>('roundtrip', { ok: false, value: 0 });
  check('atomic JSON write round-trip', readBack.ok && readBack.value === 42);

  const missing = await readJson('does-not-exist', { fallback: true });
  check('missing JSON uses fallback, no throw', missing.fallback === true);

  await rm(dir, { recursive: true, force: true });

  const failed = results.filter((row) => row.startsWith('FAIL'));
  console.log('\nServer checks:');
  console.log(results.join('\n'));
  console.log(`\n${results.length - failed.length}/${results.length} server checks passed`);
  if (failed.length > 0) process.exitCode = 1;
})();
