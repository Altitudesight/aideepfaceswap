# Status: advance ALL remaining steps

## Blocked without your new project keys

I cannot finish SQL/secrets/deploy from here until you create the project and share:

1. **Project URL** — `https://xxxxxxxx.supabase.co`
2. **anon public key** — Settings → API
3. Confirm **PayPal sandbox Client ID + Secret** ready (Secret stays in terminal/dashboard)

Optional: `DEEPSWAPPER_TOKEN` (face swap will 503 until set).

## Automated path (this machine)

```bash
cd /Users/joaocosta/Downloads/DeepFaceSwap
cp .env.example .env.local
# edit .env.local with URL + anon key

chmod +x scripts/go-live-setup.sh
./scripts/go-live-setup.sh
```

The script: updates `config.toml` → waits for SQL → `supabase login` → link → secrets → deploy 3 functions.

CLI: use `npx supabase` (Homebrew blocked by Xcode).

## Manual path (dashboard only)

See `docs/NEW-SUPABASE.md` + `docs/DEPLOY-NOW.md`.

## After deploy

```sql
INSERT INTO public.admin_roles (user_id, role)
VALUES ('YOUR-USER-UUID', 'admin');
```

Then Admin → PayPal (sandbox Client ID, Sandbox ON) → `npm run dev` → test payment → test swap.

## Hosting cutover

Set the same `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` on Vercel/Netlify/etc. and redeploy **this** repo build.
