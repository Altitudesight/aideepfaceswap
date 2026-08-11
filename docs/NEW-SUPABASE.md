# Create a NEW Supabase project (recommended)

You keep Free ($0) with limits. Old project users/data are NOT copied unless you export them.

## 1. Create project

1. https://supabase.com/dashboard → **New project**
2. Organization = **yours**
3. Name: `deepfaceswap` (or similar)
4. Generate DB password → save it
5. Region close to your users
6. Plan: **Free** is fine to start

Wait until status is **Active**.

## 2. Copy API keys

**Project Settings → API**:

- Project URL → `VITE_SUPABASE_URL`
- `anon` `public` key → `VITE_SUPABASE_ANON_KEY`
- `service_role` → **never** put in frontend; only Edge secrets / CLI

Create locally:

```bash
cp .env.example .env.local
# edit .env.local with the new URL + anon key
```

## 3. Run bootstrap SQL

**SQL Editor → New query** → paste entire file:

`supabase/migrations/20260804_bootstrap_new_project.sql`

→ Run (should succeed).

## 4. Auth settings

**Authentication → Providers**: Email ON  
**URL configuration**: add your site URL + `http://localhost:5173`

## 5. Create your admin user

1. Sign up on the app (or Auth → Users → Add user)
2. Copy that user’s UUID
3. SQL Editor:

```sql
INSERT INTO public.admin_roles (user_id, role)
VALUES ('PASTE-USER-UUID-HERE', 'admin');
```

## 6. PayPal (your app)

**Edge Functions → Secrets**:

| Secret | Value |
|--------|--------|
| `PAYPAL_CLIENT_ID` | sandbox Client ID |
| `PAYPAL_CLIENT_SECRET` | sandbox Secret |
| `PAYPAL_MODE` | `sandbox` |
| `DEEPSWAPPER_TOKEN` | when you have one |
| `ALLOWED_ORIGIN` | `http://localhost:5173` then your domain |

Also fill **Admin → PayPal** on the site (Sandbox Client ID, Sandbox ON).

## 7. Deploy Edge Functions

```bash
brew install supabase/tap/supabase   # if needed
cd /Users/joaocosta/Downloads/DeepFaceSwap
supabase login
supabase link --project-ref YOUR_NEW_PROJECT_REF
supabase functions deploy faceswap
supabase functions deploy paypal-fulfill
supabase functions deploy paypal-webhook
```

Project ref = Settings → General → Reference ID  
Update `supabase/config.toml` `project_id` to that ref.

## 8. Point the website at the new project

Wherever the site is hosted (Vercel / Netlify / other), set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Redeploy the **frontend from this repo** (includes secure PayPal/faceswap client).

Until hosting env vars change, the **public domain still uses the old Supabase**.

## 9. Smoke test

- [ ] Login /admin works  
- [ ] PayPal sandbox checkout grants credits  
- [ ] Face swap deducts 1 credit  

## What you lose vs old project

- Old customer accounts (unless migrated)
- Old subscriptions/credits
- Old GA scripts / settings

That is expected for a clean ownership cutover.
