# Deployment
## Supabase
1. Create a project (a **new, empty** one; these migrations assume no existing tables).
2. Run each file in `supabase/migrations` in order in the SQL editor, or `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f <file>`.
3. Storage: migration 0008 creates the public `media` bucket and its policies; confirm it exists.
4. Auth: set Site URL, add `https://your-domain/account/reset` to redirect URLs, configure SMTP, choose whether email confirmation is required, minimum password length 10. The reset page expects the default implicit-flow recovery link (token in the URL fragment).
5. Create the first Super Admin (README).

## Verify locally first
`npm install && npm run typecheck && npm run lint && npm run build && npm start`. Expect to fix any type or lint findings: these have not been run yet.

## GitHub and Vercel
Push the folder to a repository (no secrets; `.env*.local` is ignored). Import it in Vercel, add the environment variables, deploy. Set `NEXT_PUBLIC_SITE_URL` to the final domain and redeploy.

## Store setup
Admin → Settings (contact details, VAT, BIN), Payment Setup (real numbers; only Cash on Delivery is active by default), Shipping (charges), Content Studio (banners, pages), Product Studio. Have the policy pages reviewed legally. Replace placeholder artwork with real photography.

## SSLCOMMERZ
Set the server variables, activate the `sslcommerz` method, test in sandbox (`SSLCOMMERZ_LIVE=false`) with a public URL so the IPN can reach `/api/payments/sslcommerz/ipn`. Never tested against SSLCOMMERZ servers.
