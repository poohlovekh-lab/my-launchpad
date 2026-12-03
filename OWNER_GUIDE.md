# Owner guide — My Launchpad

This is written for the person who owns the deployment. It uses the **actual button names** you will see in the app and tells you what each one can and cannot do today.

---

## 1. Start the preview

On the server (Node 24, macOS/Linux/WSL):

```bash
cd ammora-launchpad
npm install --no-audit --no-fund     # once, to create package-lock.json
npm run start:local                  # or: npm run start:local -- --port 3100
```

The helper prints `Preview ready: http://127.0.0.1:PORT` and six demo links. Keep the session running. Stop with **Ctrl+C**.

Environment is read from `.env.local` (copy `.env.example`). Nothing is required for the DEMO review.

---

## 2. Review the DEMO

1. Open `/`. You should see the `DEMO MODE` badge, a featured strip, the market summary and the feed.
2. In the header, change **DEMO role** to `Holder` → open **Portfolio**.
3. Set the role to `Creator` → **Creator** → **Manager** on a launch → read the *Trading & graduation* and *Recovery* tabs.
4. Set the role to `Operator` → **More → Operator (DEMO role)**.
5. Open **Terminal** and try the 203-command explorer with **Dry run (manifest only)**.

Every token, balance and receipt is fictional. That is intentional and labelled on every surface.

---

## 3. Rename the product

**Operator → Branding & storage → Branding**

1. Change **Product name**, **Tagline** and **Description**.
2. Paste the server's operator token into **Operator token (server-side check)**. It is sent once as `x-operator-token` and cleared from the field; it is never stored in the browser.
3. Press **Save branding**. Reload the page: the header and footer show the new name.

For a build-time default, edit `src/config/site.ts` (`name`, `tagline`, `description`).

If you see `OPERATOR_TOKEN_NOT_CONFIGURED`, set `OPERATOR_TOKEN` in the hosting secret store and restart. Without it, every write returns 403 — that is the intended default.

---

## 4. Storage and images

**Operator → Branding & storage → Media & storage**

- Current state is **Local demo**. The **Test connection** button is disabled until an external provider is connected, because there is nothing to test.
- Creators never see credentials: on `/create` they only get **Choose file**, drag & drop, **Replace** and the remove button.
- Uploads are validated on the server by real bytes (PNG/JPEG/WebP/GIF only; HTML/SVG rejected), max **2 MB**, dimensions **32×32 … 4096×4096**, with a best-effort 12/minute rate limit.
- Uploaded assets are stored at `LAUNCHPAD_DATA_DIR` (default `.data/`, automatic OS-temp fallback on read-only hosts) and served from `/api/storage/asset/[id]`.
- A local asset is marked **not live-eligible**. It can never become live token metadata. Readiness (`/api/deploy/status`) keeps live publication blocked until a provider is connected and read back anonymously.

To go live later: select **one** provider (Cloudinary recommended for images; Supabase Storage or Pinata as alternatives), put its credentials in server-only env vars (`CLOUDINARY_*`, `SUPABASE_*`, `PINATA_*`), implement/verify the adapter, then upload a test image and fetch it anonymously from a second browser profile before enabling live Create.

---

## 5. Graduation policy — the one rule to respect

**Operator → Configs / fees**

- The **Default graduation profile** is `Standard target — 6.5 WETH`, raw threshold `6500000000000000000`, measured as **net quote reserve on the curve**. It is a *recommended target*, not a registered Config (`registeredConfigId: null`).
- **Config #6** (chain 91342, registry `0x6d04…0aF9`, hash `0x6048…e667`) is **quarantined**. The Create wizard blocks it even if the Registry reports it enabled. Do not switch to #10 silently, and do not treat #4/#5 as quick defaults.
- **Curve & migration budget check** runs the three bigint invariants. Press **Load passing example** and **Load failing example** to see both outcomes. The numbers are an illustration, not a policy.
- **Owner inputs still required** lists exactly what is missing. Until those exist and are signed, live Create stays unavailable while DEMO Create works.

If you obtain a Config, revalidate it in `/create` under **Advanced: revalidate an imported Config identity** (Config ID + config hash). An on-chain Config is not automatically approved.

---

## 6. Deployment

**Operator → Deployment**

- Readiness checks come from `/api/deploy/status` (server-evaluated, secret-free).
- **Deploy** is disabled while blockers exist, and would still be refused server-side: DEMO preview cannot deploy and this build has no provider workflow.
- Costs: none quoted. A deployment may create paid resources and needs your explicit approval.
- Rollback: nothing exists to roll back yet.

There is no way to publish from this build. That is deliberate.

---

## 7. Restart and recovery

| Situation | What to do |
| --- | --- |
| Port in use | **Ctrl+C**, then `npm run start:local -- --port 3100`. The helper never kills another app. |
| Stale `.ammora-start.lock` | Check the recorded PID; delete the file only if that session is gone. |
| `npm ci` fails | Read the error. Do not delete the lockfile to bypass it. |
| Storage not writable | Set `LAUNCHPAD_DATA_DIR` to a writable path and restart; readiness reports durable vs ephemeral. |
| Upload rejected | Read the reason: type, size, dimensions or active content. Retry with a different file. |
| Draft lost | Drafts live in `LAUNCHPAD_DATA_DIR/drafts.json`; there is no cloud sync. |

---

## 8. What you still own

- Approved terms and a privacy policy (both pages are **drafts** today)
- A real support channel (currently “not configured” everywhere, by design)
- A registered graduation Config + recipients + fee split
- A media provider account
- A verified Ammora deployment and role qualification
- Any mainnet decision (not supported by this build)
