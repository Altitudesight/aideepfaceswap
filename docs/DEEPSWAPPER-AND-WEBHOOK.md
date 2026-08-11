# Deepswapper + Stripe webhook + domain

Domain set: **https://aideepfaceswap.com**  
`ALLOWED_ORIGIN` secret already updated.

---

## 1) Deepswapper — onde buscar o token

O site antigo chama `https://api.deepswapper.com/swap` com um `security.token`.

### Onde obter
1. Abre o site / API do fornecedor:
   - https://deepswapper.com → link **Use our API**  
   - ou directamente: https://apis.maxstudio.ai/face-swap-api  
2. Cria conta / login no painel da API  
3. Gera ou copia o **API token** (às vezes chamado security token / API key)  
4. Cola em `.env.secrets.local`:

```
DEEPSWAPPER_TOKEN=...
```

5. Diz **deepswapper ready**

**Nota:** Os tokens que vinham no código antigo eram do vendedor — **não uses**. Precisas de token da **vossa** conta (senão a faturação/limites não são vossos).

Se a API MaxStudio usar formato diferente do `api.deepswapper.com`, avisamos e adaptamos a Edge Function.

---

## 2) Stripe webhook — onde buscar o `whsec_...`

### No Dashboard Stripe (Test mode ON)
1. https://dashboard.stripe.com/test/webhooks  
2. **Add endpoint**
3. Endpoint URL:

```
https://wzxgqthllljbfawxstwq.supabase.co/functions/v1/stripe-webhook
```

4. Events to send: escolhe **`checkout.session.completed`**
5. **Add endpoint** → abre o endpoint → **Reveal** / **Signing secret**  
6. Copia `whsec_...` → `.env.secrets.local`:

```
STRIPE_WEBHOOK_SECRET=whsec_...
```

7. Diz **webhook ready**

Até lá, o site já atribui créditos no **redirect** após pagamento (já testaste). O webhook é backup / mais robusto.

---

## 3) Domínio

Já configurado: `https://aideepfaceswap.com`

Se usarem também `www.aideepfaceswap.com`, redireccionem www → non-www no GoDaddy (recomendado) **ou** digam e ajustamos CORS.
