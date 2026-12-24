# Running and deploying NEGADÉ

[Open the production site](https://negade-ai.vercel.app) · [Read the source](https://github.com/shadowtheakatsuki/NEGADE-AI) · [Check the current AI configuration](https://negade-ai.vercel.app/api/analyse)

## First visit

No setup is needed to replay an example. Start with the [clothing demo](https://negade-ai.vercel.app/workspace?demo=0). Select **Analyse** to view the order immediately. Then open the [electronics shop](https://negade-ai.vercel.app/workspace?demo=2) and decide which item the customer wants four of. Use **Next chat** on the homepage to switch examples or choose **Samples** in the workspace. The empty paste screen also offers an English bookshop chat, an Amharic flower order and a mixed-language shoe exchange. Demo edits disappear on a refresh. The personal workspace uses storage in the current browser profile.

## Windows Command Prompt

Install Git, Node.js 22 and npm. The local QA environment used Node 22.18. Run these commands from a directory where you want to keep the source. An existing checkout only needs the last two commands, run from its project root.

```bat
git clone https://github.com/shadowtheakatsuki/NEGADE-AI.git
cd NEGADE-AI
npm ci
npm run dev
```

Open [the local server](http://localhost:3000). Check the address printed by Next if that port was occupied. Use **Ctrl+C** in the terminal to stop the server. For a production build, run the following from the same project folder.

```bat
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

## Optional Gemini configuration

The demo, local parser, manual order editor and invoice generator work with an empty environment. Gemini handles complex free-form conversations, screenshot transcription and live evaluation. Use a dedicated credential with appropriate quotas.

### Local machine

Run `node scripts/setup-gemini.mjs` in an interactive terminal. Paste the key into the hidden prompt and press Enter. The helper writes to the ignored `.env.local` file in the repository root and preserves existing variables. Restart the server. The file is plain text, so protect access to your user account. Keep this credential out of Git, screenshots, command-line arguments and chat.

| Setting | Visibility | Meaning |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server | Preferred key for the official Google Gen AI SDK |
| `GOOGLE_API_KEY` | Server | Fallback if the preferred variable is blank. Use only a dedicated Gemini credential. |
| `GEMINI_MODEL` | Server | Model ID, default `gemini-3.5-flash` |
| `NEXT_PUBLIC_GITHUB_URL` | Public | Optional override for the repository link |

### Hosted application

The current project is **negade-ai**. The first releases were built directly from a selected source snapshot on Vercel. They included the lockfile, runtime source and build configuration. The GitHub repository and Vercel project have separate release steps.

1. Open the project's **Settings → Environment Variables**. Add the server value `GEMINI_API_KEY` for **Production**. Never use a `NEXT_PUBLIC_` prefix for credentials.
2. Redeploy the latest working production source. Changing a local file or saving a variable alone does not update an existing deployment.
3. Visit [the status route](https://negade-ai.vercel.app/api/analyse). Its JSON includes `available`, `model` and `version`. Availability checks configuration only.
4. Open the [evaluation lab](https://negade-ai.vercel.app/evaluation), choose **Live Gemini**, run one public case and confirm sending it. Inspect the actual events and compare against the expected order before using private data.
5. Review [privacy](privacy.md), provider quotas and request controls before broad public use. Each server instance currently limits requests independently.

To enable Git-based deployments later, connect the intended GitHub repository to this **existing** Vercel project under the project's Git settings. Use the root directory, Next.js preset, Node 22, npm lockfile, `npm run build` and automatic output detection. Use `main` as the production branch. Confirm the latest tested code is on GitHub before connecting. An import into a different project would have its own domain and environment.

## Troubleshooting

| Symptom | How to proceed |
| --- | --- |
| The workspace shows **Local mode** | Paste one message per line. Use `Customer:` and `Seller:`, or `ገዢ:` and `ሻጭ:`. Select **Analyse locally** and review flagged instructions. |
| The upload dialog offers **Paste text instead** | The server lacks Gemini access. Paste the text manually or configure the deployment. |
| Live analysis failed | Keep the chat open. Check the configured model, key, quota and network. Retry after a rate limit or continue in the manual editor. |
| A payment is still outstanding | Check the transfer independently and use the merchant verification action. A customer claim alone never reduces the balance. |
| A record seems missing | Check whether you are in a temporary sample, a different browser profile or a different origin. Localhost and production do not share data. |

## Browser tests

Start the local production server first. Open another CMD window in the repository root.

```bat
npx playwright install chromium
set "PREVIEW_URL=http://127.0.0.1:3000"
npm run e2e
```

For a separate API check use `node tests/api.mjs` on a fresh local instance without a key. This intentionally consumes a rate limit and should stay off the public server. See [review notes](review.md) for the distinctions between browser simulation, local API tests and deployment checks.
