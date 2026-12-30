# Relay Frontend

React + Vite + Tailwind dashboard for Relay.

## Local Development

```bash
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:8000` by default.

## Separate Production Deployment

Set `VITE_API_BASE_URL` at build time to your deployed `relay-backend` URL (no trailing slash), for example:

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
```

Deploy the generated `dist/` folder to any static host (Vercel, Netlify, Cloudflare Pages, S3/CloudFront, etc.) with SPA fallback routing to `index.html`, and add the frontend origin to `CORS_ORIGINS` on `relay-backend`.
