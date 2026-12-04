# Environment variables
| Name | Scope | Required | Purpose |
|---|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | public | yes | Supabase project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | public | yes | anon / publishable key |
| NEXT_PUBLIC_SITE_URL | public | yes | canonical origin, no trailing slash |
| SUPABASE_SERVICE_ROLE_KEY | **server secret** | SSLCOMMERZ only | gateway confirmation |
| SSLCOMMERZ_STORE_ID | server secret | SSLCOMMERZ only | |
| SSLCOMMERZ_STORE_PASSWORD | server secret | SSLCOMMERZ only | |
| SSLCOMMERZ_LIVE | server | no | `true` only with live credentials |
