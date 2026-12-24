# Running and deploying NEGADÉ

Use the project directory containing package.json and the lockfile. Install dependencies with `npm ci`. For development, run `npm run dev`. For a production build, run `npm run build` followed by `npm start`. The default local address is http://localhost:3000.

For Vercel, select the Next.js framework preset and the same project root. No model provider, external database or API credentials are needed. The read-only /api/analyse endpoint describes text-only local processing for compatibility with previously opened clients. It rejects POST requests.

Run `npm test`, `npm run typecheck` and `npm run lint`. With a local server running and a Playwright browser installed, run `npm run e2e`. Use PREVIEW_URL to point the browser tests at an isolated test instance. These tests clear their browser storage.

Before publishing, verify a mixed-language chat, an ambiguous correction, a payment claim, cancellation, a PDF export and the captioned walkthrough.
