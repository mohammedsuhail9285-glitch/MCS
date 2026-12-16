# Deployment guide

This guide describes a conventional single-server deployment (Node + PostgreSQL behind
Nginx with HTTPS). Container platforms work the same way: run two Node processes and one
managed PostgreSQL.

## 1. Prepare the server

- Ubuntu/Debian server with Node.js 20+ and PostgreSQL 15+.
- Create a database and least-privilege user.
- DNS for the store domain, TLS certificate (e.g. Let's Encrypt).

```sql
CREATE USER cadence WITH PASSWORD 'strong-db-password';
CREATE DATABASE cadence OWNER cadence;
```

## 2. Configure environment

`backend/.env`:

```env
NODE_ENV=production
PORT=4000
DATABASE_URL="postgresql://cadence:strong-db-password@127.0.0.1:5432/cadence?schema=public"
JWT_ACCESS_SECRET=<openssl rand -hex 48>
JWT_REFRESH_SECRET=<openssl rand -hex 48>
FRONTEND_URL=https://shop.example.com
CORS_ORIGINS=https://shop.example.com
COOKIE_SECURE=true
COOKIE_DOMAIN=
API_PUBLIC_URL=https://shop.example.com

RAZORPAY_KEY_ID=rzp_live_or_test_xxx
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
EMAIL_HOST=...
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=...
EMAIL_PASSWORD=...
EMAIL_FROM="Cadence Cycles <no-reply@shop.example.com>"
```

`frontend/.env.local` (or platform env):

```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_SITE_URL=https://shop.example.com
API_URL=http://127.0.0.1:4000
```

Law: never commit `.env` files. Rotate any secret that has ever been shared or logged.

## 3. Install, migrate, seed

```bash
npm run setup
npm --prefix backend run db:deploy      # applies committed migrations only
```

Do **not** run the development seed in production. Create the administrator securely:

```bash
ADMIN_EMAIL=owner@shop.example ADMIN_PASSWORD='strong-password' ADMIN_NAME='Owner' \
  npm --prefix backend run admin:create
```

Populate real categories/products through the admin UI (or a reviewed import script).
Replace sample reviews, policies, store settings and imagery.

## 4. Build and run

```bash
npm run build
```

Run both processes with a supervisor. Example with systemd:

`/etc/systemd/system/cadence-api.service`

```ini
[Unit]
Description=Cadence API
After=network.target postgresql.service

[Service]
Type=simple
User=cadence
WorkingDirectory=/srv/cadence/bicycle-ecommerce/backend
EnvironmentFile=/srv/cadence/bicycle-ecommerce/backend/.env
ExecStart=/usr/bin/node dist/server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

`/etc/systemd/system/cadence-web.service`

```ini
[Unit]
Description=Cadence Storefront
After=network.target cadence-api.service

[Service]
Type=simple
User=cadence
WorkingDirectory=/srv/cadence/bicycle-ecommerce/frontend
EnvironmentFile=/srv/cadence/bicycle-ecommerce/frontend/.env.local
ExecStart=/usr/bin/npm run start -- -p 3000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cadence-api cadence-web
```

## 5. Reverse proxy

The storefront proxies `/api` and `/uploads` internally, so Nginx only needs the Next.js
origin. However exposing the API directly for webhooks is optional; the public webhook URL
goes through the Next proxy as well.

`/etc/nginx/sites-available/cadence`

```nginx
server {
  listen 443 ssl http2;
  server_name shop.example.com;

  ssl_certificate     /etc/letsencrypt/live/shop.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/shop.example.com/privkey.pem;

  client_max_body_size 10m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

server {
  listen 80;
  server_name shop.example.com;
  return 301 https://$host$request_uri;
}
```

The backend trusts the first proxy (`trust proxy = 1`) for secure cookies and rate-limit
IPs.

## 6. Razorpay webhook

Razorpay Dashboard → Settings → Webhooks:

- URL: `https://shop.example.com/api/payments/webhook/razorpay`
- Events: `payment.captured`, `payment.authorized`, `payment.failed`, `refund.processed`
- Secret: same value as `RAZORPAY_WEBHOOK_SECRET`

Test with a real test-mode payment and replay the webhook to confirm idempotency. Do not
claim live payment readiness until this has been verified with real credentials.

## 7. Image and email providers

- **Cloudinary:** set the three credentials. New admin uploads go to Cloudinary; existing
  local seed paths remain valid. Add your Cloudinary hostname to
  `frontend/next.config.mjs` if you use a custom distribution domain.
- **SMTP:** set host/port/user/password/from. Verify password reset and order
  confirmation deliverability. Without SMTP, emails are only logged.
- **Uploads volume:** local uploads live in `backend/uploads`; back it up or move to
  Cloudinary when scaling horizontally.

## 8. Database operations

- Backups: `pg_dump` nightly, encrypted off-site; test restores regularly.
- Migrations: run `db:deploy` before starting the new API version; keep backward
  compatibility during rolling deploys.
- Monitoring: `/health` checks the database. Ship API logs (pino JSON) to your log stack.
- Retention: orders are restricted from user deletion by design. Provide a documented
  data-deletion process for privacy requests.

## 9. Security checklist

- [ ] `COOKIE_SECURE=true` and HTTPS everywhere.
- [ ] Fresh 48-byte JWT secrets, not development values.
- [ ] Database not publicly reachable; least-privilege user.
- [ ] Razorpay **live** keys only after test-mode verification; webhook secret set.
- [ ] CORS/FRONTEND_URL contain only the real origin.
- [ ] Rate limits sized for expected traffic; add CDN/WAF if needed.
- [ ] Admin password strong and unique; sample accounts removed.
- [ ] Sample catalog, reviews, testimonials and policy text replaced.
- [ ] Backups + restore drill; health monitoring and alerting.
- [ ] Upload directory permissions and size limits reviewed.
- [ ] Dependency audit (`npm audit`) and a patch cadence.

## 10. Scaling notes

- The API is stateless (cookies + DB), so multiple instances can sit behind a load balancer.
- Store uploads in Cloudinary (or shared object storage) when running more than one API
  instance.
- Use managed PostgreSQL with connection pooling (PgBouncer) at higher concurrency.
- The Next.js frontend can be deployed on Vercel or the same host; set `API_URL` to a
  reachable backend and keep `NEXT_PUBLIC_API_URL` empty for same-origin proxying.
