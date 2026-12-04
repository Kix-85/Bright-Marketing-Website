# React + Vite

## Contact email delivery

The contact form posts to the dedicated Vercel serverless function at `/api/contact`. It does not call the endpoint until the visitor submits the form. Delivery uses Resend; keep all three values server-side and never add a `VITE_` prefix.

Create `frontend/.env.local` for local development (or configure the same variables under **Project → Settings → Environment Variables** in Vercel):

```dotenv
RESEND_API_KEY=re_...
CONTACT_EMAIL=the-private-business-inbox@example.com
SENDER_EMAIL=Bright Marketing <contact@yourdomain.com>
```

Replace the sender address with a Bright Marketing domain verified in Resend. `CONTACT_EMAIL` is private and is never returned by the API. Restart the local server after changing environment variables. Plain Vite does not provide `/api/contact`.

For local contact delivery through the Vercel function, run `vercel dev` from `frontend/` with the Resend values available in that environment. The standalone backend does not handle contact submissions.

## News and CMS API setup

GNews requires a private API key, so external news uses a server-side proxy by default. Set `GNEWS_API_KEY` in Vercel for `frontend/api/news.js` and in `backend/.env` for the optional backend. During local Vite development, the `/api/news` middleware reads `GNEWS_API_KEY` from the frontend `.env` on the server and does not expose it to the browser. In production, the frontend uses a configured backend first and falls back to the Vercel news function. A `VITE_GNEWS_API_KEY` is supported only as a final development-only fallback and is exposed to the browser; do not use it in production.

To use a separately deployed backend, set `VITE_BACKEND_URL` to its public base URL in the frontend deployment. This is a public URL, not a secret. Allow the deployed frontend origin in the backend's `FRONTEND_ORIGIN` setting. Backend news uses `/api/news`; My News uses `/api/my-news`. The backend can read a CMS feed using server-only `MY_NEWS_API_URL` and optional `MY_NEWS_API_TOKEN`. Without a CMS URL, it serves `backend/data/myNews.json`. If there is no backend configured, the My News UI uses `src/data/myNews.js` as its local fallback.

Set `VITE_BACKEND_URL` in the frontend's Vercel environment only when using a separate backend. On Vercel, add `GNEWS_API_KEY` for the news serverless function, alongside the three Resend variables above. On the backend host, configure `GNEWS_API_KEY`, `FRONTEND_ORIGIN`, and (when using a CMS) `MY_NEWS_API_URL` and `MY_NEWS_API_TOKEN` as server-side environment variables.

For local development with a backend, set `VITE_BACKEND_URL=http://localhost:5001` in `frontend/.env.local`, put `GNEWS_API_KEY` (and optional CMS values) in `backend/.env`, allow `http://localhost:5173` (the default) through the backend CORS setting, run `npm run dev` from `backend/`, then run `npm run dev` from `frontend/`. Without a backend URL, My News uses its local mock and external news uses the Vite news proxy. `/api/contact` remains reserved for the Vercel function.

The API keeps a small in-memory rate limit per serverless instance (five requests per ten minutes). Vercel may run multiple instances, so this is a basic spam deterrent rather than a globally shared quota.

## My News articles

Manage the locally authored My News list in `src/data/myNews.js`. Add objects with `title`, `description`, `image`, `source`, and `publishedAt` fields to show them in the existing news card layout; optional `content` is available for article text. My News is bundled with the site and does not depend on the external news API.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
