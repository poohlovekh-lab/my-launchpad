#!/usr/bin/env node
// One-command local preview for My Launchpad (Next.js App Router).
// Derived from docs/sources/launchpad/start-local.mjs (Ammora local start reference).
// Node 24 on macOS/Linux/WSL. No wallet or transaction code runs here.
//
// What this helper does that the reference does not: it also proves the
// full-stack surface (health + deploy readiness + durable settings API) before
// printing the preview URL, and it prints the DEMO scenario deep links.
import { readFile, writeFile, mkdir, access, open, unlink } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lockPath = resolve(root, '.ammora-start.lock');
const stampPath = resolve(root, 'node_modules/.ammora-start.json');
let ownsLock = false;
let child;
let childDone;
let stopping = false;
const hash = (value) => createHash('sha256').update(value).digest('hex');
const exists = (path) => access(path).then(() => true, () => false);

function run(args, env = process.env) {
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('Start this helper with npm run start:local from the web app directory.');
  child = spawn(process.execPath, [npm, ...args], { cwd: root, env, stdio: 'inherit', detached: true });
  childDone = new Promise((resolveDone, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => resolveDone({ code, signal }));
  });
  childDone.catch(() => {});
  return childDone;
}

async function stop(code) {
  if (stopping) return;
  stopping = true;
  if (child?.pid && child.exitCode === null && child.signalCode === null) {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch (error) {
      if (error.code !== 'ESRCH') console.error(error.message);
    }
    const done = await Promise.race([childDone.then(() => true, () => true), delay(5000).then(() => false)]);
    if (!done) {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {}
    }
  }
  if (ownsLock) await unlink(lockPath).catch(() => {});
  process.exit(code);
}
process.once('SIGINT', () => void stop(130));
process.once('SIGTERM', () => void stop(143));

try {
  const major = Number(process.versions.node.split('.')[0]);
  if (major !== 24) throw new Error(`Use Node 24 (this runtime is ${process.version}), then run npm run start:local again.`);
  if (process.platform === 'win32') throw new Error('This launcher supports macOS/Linux/WSL. Use WSL or a tested native Windows launcher.');
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--port')) throw new Error('Usage: npm run start:local -- [--port 3000]');
  const portText = args[1] ?? '3000';
  if (!/^\d+$/.test(portText) || Number(portText) < 1024 || Number(portText) > 65535) throw new Error('Use a port between 1024 and 65535.');
  const port = Number(portText);

  const packageBytes = await readFile(resolve(root, 'package.json'));
  const pkg = JSON.parse(packageBytes);
  if (pkg.workspaces || !/^next dev(?:\s|$)/.test(pkg.scripts?.dev ?? '')) {
    throw new Error('This helper needs a standalone Next.js web app with a next dev script.');
  }
  if (!(await exists(resolve(root, 'package-lock.json')))) {
    throw new Error(
      'No package-lock.json yet. Run `npm install` once to generate and commit the lockfile, then run npm run start:local again. (This build sandbox ships without Node.js, so the lock was produced by the CI workflow, not here.)',
    );
  }
  const lockBytes = await readFile(resolve(root, 'package-lock.json'));
  const fingerprint = hash(Buffer.concat([packageBytes, lockBytes, Buffer.from(`${process.version}/${process.platform}/${process.arch}`)]));

  let handle;
  try {
    handle = await open(lockPath, 'wx');
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Error('Another start session or a stale .ammora-start.lock exists. Inspect its PID and session; stop the owned session or remove only a verified stale lock.');
  }
  ownsLock = true;
  await handle.writeFile(JSON.stringify({ pid: process.pid, root, port, startedAt: new Date().toISOString() }) + '\n');
  await handle.close();

  await new Promise((resolveFree, reject) => {
    const probe = createServer();
    probe.once('error', () => reject(new Error(`Port ${port} is unavailable. Inspect the existing app or choose --port; no process was stopped.`)));
    probe.listen(port, '127.0.0.1', () => probe.close(resolveFree));
  });

  let stamp;
  try {
    stamp = JSON.parse(await readFile(stampPath, 'utf8'));
  } catch {}
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const dependenciesPresent = (await Promise.all(deps.map((name) => exists(resolve(root, 'node_modules', name, 'package.json'))))).every(Boolean);
  const modulesLock = resolve(root, 'node_modules/.package-lock.json');
  const modulesHash = (await exists(modulesLock)) ? hash(await readFile(modulesLock)) : null;
  if (stamp?.fingerprint === fingerprint && modulesHash && stamp.modulesHash === modulesHash && dependenciesPresent) {
    console.log('Dependencies match this lockfile and runtime; reusing the completed installation.');
  } else {
    console.log('Installing the locked web app dependencies (npm ci)…');
    const installed = await run(['ci', '--no-audit', '--no-fund']);
    if (installed.code !== 0) throw new Error(`npm ci failed (${installed.code ?? installed.signal}). Fix the reported cause before restarting; the server was not started.`);
    await mkdir(dirname(stampPath), { recursive: true });
    await writeFile(stampPath, JSON.stringify({ fingerprint, modulesHash: hash(await readFile(modulesLock)) }) + '\n');
  }

  const startId = randomUUID();
  const url = `http://127.0.0.1:${port}`;
  console.log('Starting the local preview and checking its health, storage readiness and settings routes…');
  const running = run(['run', 'dev', '--', '--hostname', '127.0.0.1', '--port', String(port)], { ...process.env, AMMORA_START_ID: startId });
  let exited;
  running.then(
    (result) => {
      exited = result;
    },
    (error) => {
      exited = { error };
    },
  );

  const deadline = Date.now() + 120_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`Dev server exited before readiness: ${JSON.stringify(exited)}`);
    try {
      const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(4000), cache: 'no-store', redirect: 'error' });
      if (response.ok) {
        const health = await response.json();
        if (health.startId !== startId) throw new Error('FOREIGN_SERVER');
        const home = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: 'error' });
        if (home.ok && (home.headers.get('content-type') ?? '').includes('text/html')) {
          const readiness = await fetch(`${url}/api/deploy/status`, { signal: AbortSignal.timeout(4000), cache: 'no-store' });
          const settings = await fetch(`${url}/api/settings`, { signal: AbortSignal.timeout(4000), cache: 'no-store' });
          if (!readiness.ok) throw new Error(`DEPLOY_STATUS_${readiness.status}`);
          if (!settings.ok) throw new Error(`SETTINGS_${settings.status}`);
          const deploy = await readiness.json();
          if (!deploy?.storage?.writable) throw new Error('STORAGE_NOT_WRITABLE');
          ready = true;
          break;
        }
      }
    } catch (error) {
      if (error.message === 'FOREIGN_SERVER') throw new Error('A different process answered on the selected port. This preview was not accepted.');
      if (/^STORAGE_NOT_WRITABLE$/.test(error.message)) throw new Error('The app could not write durable local data. Set LAUNCHPAD_DATA_DIR to a writable path and restart.');
    }
    await delay(500);
  }
  if (!ready) throw new Error('Preview did not become ready in 120 seconds. Inspect the logs and /api/health setup; no success was reported.');

  console.log(`\nPreview ready: ${url}`);
  console.log('DEMO scenario links:');
  console.log(`  Home / discovery      ${url}/`);
  console.log(`  Launch terminal       ${url}/terminal`);
  console.log(`  Token detail + chart  ${url}/launch/91342/0x36f29131d85b4aeb5be04d84093a8afdff2493ad`);
  console.log(`  Create (wizard)       ${url}/create`);
  console.log(`  Operator workspace    ${url}/operator`);
  console.log(`  Health                ${url}/api/health`);
  console.log('\nKeep this session running. Open the URL and inspect the UI. This verifies serving and local storage only, not wallet or financial functionality.\n');

  const result = await running;
  await stop(result.code ?? 1);
} catch (error) {
  console.error(`\nLocal start stopped: ${error.message}`);
  await stop(1);
}
