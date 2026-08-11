# Deploy DeepFaceSwap to GoDaddy (static hosting)

This app is a Vite SPA. On GoDaddy you upload the **contents of `dist/`**
(not the whole repo) into `public_html` (or your domain folder).

## Before upload (already prepared in this repo when you run build)

1. `.env.production` points at your Supabase project  
2. `npm run build` creates `dist/`  
3. `dist/.htaccess` enables React Router routes (`/dashboard`, `/admin`, …)

## Upload steps (cPanel / File Manager)

1. Build locally (or use the ready `dist/` folder after we build):

```bash
cd /Users/joaocosta/Downloads/DeepFaceSwap
npm run build
```

2. GoDaddy → **cPanel** → **File Manager** → `public_html`
3. **Backup** current files (download zip of old site)
4. Delete old frontend files (keep email/DNS folders if any)
5. Upload **all files inside** `dist/` (index.html, assets/, .htaccess, …)
6. Visit `https://SEU-DOMINIO.com` — hard refresh (Cmd+Shift+R)

## After DNS/domain is known

Tell us the production URL so we set:

```bash
npx supabase secrets set ALLOWED_ORIGIN="https://SEU-DOMINIO.com" --project-ref wzxgqthllljbfawxstwq
```

And in Stripe Dashboard → webhook endpoint to that same Supabase function URL.

## Checklist after go-live

- [ ] Login /auth works  
- [ ] /dashboard Subscribe → Stripe test (or PayPal sandbox)  
- [ ] /admin opens for admin user  
- [ ] Face swap works (needs `DEEPSWAPPER_TOKEN`)  
- [ ] Old Supabase project no longer used  

## Important

- Do **not** upload `.env.secrets.local` or `service_role` keys to GoDaddy  
- Only the Vite public env (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) is baked into the JS bundle — that is expected for anon keys  
- Keep PayPal/Stripe in **sandbox/test** until you verify production domain
