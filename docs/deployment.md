# Build and deployment

Use Node 22.18 or a compatible supported Node 22 release, with npm. Run these commands in the directory containing package.json.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

For development run `npm run dev` instead of building and starting. The usual address is http://localhost:3000. A prepared demo is available at /workspace?demo=0. Lab access is at /evaluation.

## Keys

Copy .env.example to .env.local only if configuring an integration. Use GEMINI_API_KEY as a server secret. GEMINI_MODEL optionally overrides gemini-3.5-flash. NEXT_PUBLIC_GITHUB_URL is the public repository URL and must contain no secrets. Leave it empty until the repository is available. The app starts without any variables.

## Vercel handoff

1. Once authorized, use a repository containing only the source, lockfile and documentation. Check that no credentials, personal exports or local browser profiles are included.
2. Import the repository into Vercel, select the project root and Next.js preset. Use Node 22, npm ci and npm run build. Leave output detection automatic. The image route uses the Node runtime.
3. Set server variables in the intended preview or production environment, enable provider quotas and review rate limits. The public repository link is compiled into the client, so rebuild after changing it.
4. Test a preview first. Verify /, /workspace?demo=0, /workspace?demo=2, /evaluation, /settings and /api/analyse. The status endpoint should show only availability, model and version. Test the coffee PDF and the payment flow in a new browser profile. Run one public lab case with explicit consent if a key is configured.
5. Publish only after owner authorization. Add the live URL and GitHub URL to the README and submission.

## Browser suite

Install Chromium with `npx playwright install chromium`. With the server running, use `npm run e2e`. Set PREVIEW_URL to override http://localhost:3000. These tests use isolated browser profiles and synthetic data. Run `node tests/api.mjs` on a fresh, keyless local instance only. That script intentionally consumes the rate limit, so allow one minute before testing analysis again.
