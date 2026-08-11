# Face swap (Deepswapper) — remaining secret

Face swap will return **503** until this is set.

1. Get an API token from your deepswapper / faceswap provider account  
2. Add to `.env.secrets.local`:

```
DEEPSWAPPER_TOKEN=your_token_here
```

3. Tell the agent **deepswapper ready** or run:

```bash
export SUPABASE_ACCESS_TOKEN=sbp_...
npx supabase secrets set DEEPSWAPPER_TOKEN="..." --project-ref wzxgqthllljbfawxstwq
```

Without this, payments still work; only AI swap is disabled.
