# Your new project — next 10 minutes

Project: `wzxgqthllljbfawxstwq`  
URL: https://wzxgqthllljbfawxstwq.supabase.co  

Done locally:
- [x] `.env.local` written
- [x] `supabase/config.toml` → project_id set
- [x] Project reachable (Auth OK)
- [ ] Tables (SQL not run yet — `pricing_plans` 404)
- [ ] CLI linked (logged-in account ≠ this project owner)
- [ ] Secrets / function deploy

## A. Run SQL (you — dashboard)

1. Sign in at:  
   https://supabase.com/dashboard/project/wzxgqthllljbfawxstwq/sql/new  
   (use the account that **owns** this project)
2. Paste bootstrap SQL (already copied to your Mac clipboard if you ran setup from this machine):  
   `supabase/migrations/20260804_bootstrap_new_project.sql`
3. Run → should succeed

## B. Fix CLI access

The CLI session sees other projects (`deepswapface`, etc.) but **not** this one.

1. https://supabase.com/dashboard/account/tokens → **Generate new token**
2. Paste here as: `SUPABASE_ACCESS_TOKEN=sbp_...`  
   OR run locally:

```bash
export SUPABASE_ACCESS_TOKEN="sbp_..."
cd /Users/joaocosta/Downloads/DeepFaceSwap
npx supabase link --project-ref wzxgqthllljbfawxstwq
```

## C. API key for Vite (important)

You sent a `sb_publishable_...` key. It works for Auth health.  
Also copy from **Settings → API** the legacy **`anon` `public`** key (usually starts with `eyJ...`) and send it — older `supabase-js` in this app is more reliable with that JWT.

## D. After you say “SQL done” + token

I will:
1. Link project  
2. Set PayPal secrets (you paste Client ID; Secret via terminal prompt)  
3. Deploy `faceswap`, `paypal-fulfill`, `paypal-webhook`  
4. Guide admin_roles + smoke test  

## PayPal secrets (ready when CLI linked)

Need sandbox:
- Client ID  
- Secret (do not paste in chat — terminal/dashboard only)
