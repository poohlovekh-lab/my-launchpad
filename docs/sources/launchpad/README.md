# Start the generated launchpad with one command

This reference is for the AI implementing a **standalone Next.js web app**, using Node 24 on macOS, Linux or WSL. It is not a launchpad generator and does not replace the complete build prompt. The Ammora SDK examples are a separate CLI project; do not add a dev server to that project merely to make a command succeed.

The AI must perform this setup and first run itself. The owner should receive an already running preview, not these steps as homework. Hosted workspaces may need their own port, bind address and preview process instead; adapt and verify that equivalent path. Native Windows is not qualified by this reference.

1. Inspect [start-local.mjs](https://docs.ammora.org/launchpad/start-local.mjs) and save it inside the generated app at `scripts/start-local.mjs`.
2. Pin compatible dependencies, generate/review `package-lock.json`, and add the following scripts to the app's existing package.json. Keep other scripts intact.

```json
{
  "scripts": {
    "dev": "next dev",
    "start:local": "node scripts/start-local.mjs"
  }
}
```

3. Add `app/api/health/route.ts` (or `src/app/api/health/route.ts` if the app uses src). Keep it public, uncached and outside wallet/auth middleware. It returns only a temporary preview marker, never environment variables or credentials.

```ts
export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { status: 'ok', startId: process.env.AMMORA_START_ID ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
```

4. Ignore `.ammora-start.lock` in Git; `node_modules` is already ignored. The lock prevents overlapping installations/startups. Do not commit either file or dependency contents.
5. In the app directory, run the following in a persistent managed terminal. Do not run a separate identical installation first.

```sh
npm run start:local
```

This checks Node and the project, installs locked dependencies with `npm ci` when needed, runs `npm run dev`, verifies its own health response and an HTML homepage, then keeps the server alive. Unchanged lockfile, manifest, runtime and installed dependency metadata reuse the installation. Review dependencies/lifecycle scripts as part of the app's normal dependency policy. The helper is not a package security audit.

Open the **actual printed URL**, inspect the page and browser errors, and continue the full page/wallet/journey tests. Readiness does not prove a complete launchpad or a successful financial action. A local URL works only while the session runs and is not a public deployment.

## Recovery and handoff

- Port in use: inspect the existing process; do not kill an unrelated app. Select a free port with `npm run start:local -- --port 3100`.
- Installation or startup failed: preserve the error, fix its cause, then retry. The helper does not hide errors or repeatedly reinstall after failure.
- Missing lockfile: the AI generates/reviews the lock. Do not delete a working lock to bypass a dependency error.
- A stale `.ammora-start.lock`: inspect the recorded PID/session. Remove it only after confirming that session is no longer running. A second simultaneous start must not overwrite it.
- Stop: Ctrl+C or SIGTERM stops the process group created by this helper and removes its lock. It never searches for or kills another app's process. An unclean OS termination may leave a stale lock.
- Handoff: record the actual project directory, running session, preview URL, DEMO/testnet mode, tested features and missing configuration. Put the restart command in OWNER_GUIDE.md for later use. Keep the server running while the owner reviews it.

Do not load CLI private-key examples into browser components. This helper never connects a wallet or submits a transaction. Real wallet actions still require the user's review and signature.

## Full-stack local review and final deployment

This reference starts one Next.js web server only. For the complete launchpad, the AI must extend/wrap `start:local` to orchestrate the application's API, durable database, file storage and required workers, apply versioned migrations and an idempotent DEMO seed, then verify every required service. Use embedded services when appropriate or a project-scoped Compose stack when Docker is available. No cloud account is needed for the first clickable review. Preserve data across reload/restart and provide owned stop/status/restart controls; destructive reset is separate.

The AI must run and verify that full stack itself, open the actual URL, provide populated page/scenario links and keep the session alive for the owner. Record first start, repeated start without duplicate seed/migration, persistence, port conflict, service failure and owned shutdown evidence in docs/local-stack-coverage.json. A homepage response alone is insufficient.

Deployment is a separate, final authenticated operator action after local review. Prepare the real provider workflow and infrastructure automation, show readiness, target, mode, costs and missing connections, then run it only when the owner selects Deploy with the required permissions. DEMO operator preview cannot deploy. Keep credentials server-side, persist deployment/job/resource identities, prevent duplicate clicks, reconcile timeouts and require actual health/smoke success before reporting a public URL. This helper performs no remote provisioning or publication.
