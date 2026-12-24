![NEGADÉ AI wordmark and tagline](docs/banner.svg)

# NEGADÉ AI · ነጋዴ

**From conversation to commerce.** Your customers chat. NEGADÉ handles the rest.

AIGen Hackathon 2026 · Ethiopia · Local Business & Commerce

Built by **Nahom Tesfaye**

**[Open the live app](https://negade-ai.vercel.app)** · [Try a prepared order](https://negade-ai.vercel.app/workspace?demo=0) · [Paste a conversation](https://negade-ai.vercel.app/paste?new=1) · [Run the evaluation](https://negade-ai.vercel.app/evaluation)

ነጋዴ በአማርኛና በእንግሊዝኛ የተጻፉ የደንበኞችን መልዕክቶች ወደ ትዕዛዝና ደረሰኝ ይቀይራል። [የልብስ ሱቁን ምሳሌ ይክፈቱ](https://negade-ai.vercel.app/workspace?demo=0&lang=am&theme=dark)። የዋጋውን ምንጭ ለማየት ዋጋውን ይጫኑ። ደንበኛው ገንዘብ እንደላከ ሲገልጽ ክፍያው የሚመዘገበው ነጋዴው ካረጋገጠ በኋላ ነው።

| Interface | Dark | Light |
| --- | --- | --- |
| English | [Open dark](https://negade-ai.vercel.app/?lang=en&theme=dark) | [Open light](https://negade-ai.vercel.app/?lang=en&theme=light) |
| አማርኛ | [ጨለማ ገጽታ](https://negade-ai.vercel.app/?lang=am&theme=dark) | [ብርሃን ገጽታ](https://negade-ai.vercel.app/?lang=am&theme=light) |

![Hovering the white hoodie shows the customer’s colour correction](docs/screens/pointer-invoice.png)

## The problem

An order in a Telegram or WhatsApp thread can change several times. A buyer swaps a colour, changes delivery to pickup and sends a payment claim in Amharic. A merchant still needs to know what to pack, what to charge and what actually arrived in the account.

NEGADÉ reconstructs an editable order from those messages, keeping the source beside the amount. English, Amharic and mixed chat are supported. Import is manual, with no linked messaging accounts.

## Turn a chat into an invoice

1. Select [Paste my chat](https://negade-ai.vercel.app/paste?new=1) or **Try an example**.
2. For pasted messages, select **Create order**. Check the quantities and prices. Answer any questions marked **Needs review**.
3. Select **View invoice → PDF** to save the invoice.

## Try it in 30 seconds

Use **Next chat** beside the replay to cycle through eight examples. A short caption explains each change. When a priced order changes value, the replay shows both totals. [Browse the example gallery](https://negade-ai.vercel.app/#product) to compare the original message with the resulting order.

1. Open the [clothing example](https://negade-ai.vercel.app/workspace?demo=0). Move the **Conversation Time Machine** to message 2, then message 3. A hoodie changes colour. The total stays at 3,600 ETB.
2. Select the 1,200 ETB unit price to highlight the seller’s exact message. Jump to the last step and select **Summary**. The customer reports 1,000 ETB. The full amount stays due until the merchant verifies receipt.
3. Open the [electronics example](https://negade-ai.vercel.app/workspace?demo=2) and answer “Make it four.” Choose **USB-C cable**. The revised order adds a manual decision to the timeline and the total becomes 2,900 ETB.
4. Open **Invoice**, switch languages and download a PDF. Demo orders are temporary. No account or key is required.

| Open a business | Change to inspect | Expected result |
| --- | --- | --- |
| [Clothing](https://negade-ai.vercel.app/workspace?demo=0) | One of three hoodies becomes white | Two black, one white. 2,600 ETB balance if the claimed payment is verified |
| [Bakery](https://negade-ai.vercel.app/workspace?demo=1) | Cake cancelled, pickup replaces delivery, cupcakes increase to a dozen | 12 × 85 ETB = 1,020 ETB |
| [Electronics](https://negade-ai.vercel.app/workspace?demo=2) | A quantity correction could apply to two different products | 2,200 ETB until the merchant resolves it |
| [Coffee](https://negade-ai.vercel.app/workspace?demo=3&lang=am) | Revised price and delivery, followed by a transliterated payment claim | 4,050 ETB total with 2,000 ETB awaiting verification |
| [Flower shop](https://negade-ai.vercel.app/workspace?demo=4&lang=am) | The customer doubles the bouquets in Amharic, then switches to pickup | 1,100 → 2,100 → 2,000 ETB |
| [Bookshop](https://negade-ai.vercel.app/workspace?demo=5) | A 100 ETB discount across five notebooks and five pens | 700 → 600 ETB |
| [Shoe shop](https://negade-ai.vercel.app/workspace?demo=6) | A mixed-language request replaces size 38 with size 39 before a new quote | One pair, 1,700 ETB plus 150 ETB delivery |
| [Lunch orders](https://negade-ai.vercel.app/workspace?demo=7) | The customer reduces the quantity, then cancels everything | 600 → 420 → 0 ETB. The original messages stay available |

![Comparing a mixed-language size change with the order](docs/screens/demo-gallery.png)

![Source evidence in the workspace](docs/screens/evidence.png)

<img src="docs/screens/mobile.png" width="270" alt="Mobile landing experience"/> <img src="docs/screens/invoice-phone.png" width="270" alt="Mobile invoice preview"/> <img src="docs/screens/workspace-am.png" width="270" alt="Amharic light workspace"/>

## What works

- Eight in-memory sample businesses with prepared, replayable steps, catalogue data and interactive order editing.
- Personal workspace with browser storage, undo and redo, order search, invoice preview, export and keyboard commands. Use Ctrl or Cmd + K.
- Time Machine with replay, speed, comparison and per-message changes. Hover or focus a timeline step to preview its value. Click or press Enter to move to it.
- A small, explicit [local grammar](lib/rules.ts) can analyse a new chat without a key. Try the five-line example below, then choose **Create order**.
- Optional server-side Gemini extraction and screenshot transcription with crop, rotate and transcript review.
- Sales analytics, inventory suggestions and separate confirmation of payments and stock deductions.

```text
Customer: I need 3 black hoodies.
Seller: 1,200 birr each.
Customer: Actually make one of them white.
Customer: I’ll pick them up myself.
Customer: 1000 ብር ልኬያለሁ
```

### Which analysis is running?

| Mode | What happens | Requires |
| --- | --- | --- |
| Prepared sample | The browser replays authored events. **Summary** opens the saved order, with totals and review items. | No key |
| Local analysis | Paste the text above into a new analysis, select **Create order**. The parser recognizes specific phrases and flags unsupported instructions. | No key |
| Live Gemini | Review the masked transcript and choose **Send to Gemini**. Image import sends a crop for transcription first, with a separate review before extraction. | A server credential and provider quota |

The hosted build was verified in local mode. [Check its current configuration](https://negade-ai.vercel.app/api/analyse) for availability, configured model and prompt version. A configured key still needs a successful live request to establish provider access.

<img src="docs/screens/analysis.png" width="650" alt="Prepared order with a reported payment awaiting verification"/> <img src="docs/screens/analysis-am.png" width="220" alt="Amharic review on a phone"/>

## Run locally

Use Node 22 and npm. In Windows Command Prompt, start in the parent folder where you want the project.

```bat
git clone https://github.com/shadowtheakatsuki/NEGADE-AI.git
cd NEGADE-AI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). If you already have the source, start in the folder containing `package.json` and skip cloning. [Deployment and troubleshooting](docs/deployment.md) covers CMD, Vercel, tests and live Gemini.

## Stack and architecture

Next.js App Router, React, strict TypeScript, Tailwind CSS, CSS design tokens, Motion, Lucide, Recharts, Zod, @google/genai, Sharp, jsPDF and Playwright. Geist, Geist Mono, Space Grotesk and Noto Sans Ethiopic are bundled locally.

```mermaid
flowchart LR
 A[Customer chat] --> B[Input validation]
 B --> C[Multimodal extraction or reviewed text]
 C --> D[Structured order events]
 D --> E[Schema validation]
 E --> F[Deterministic calculation]
 F --> G[User review]
 G --> H[Invoice and business records]
 G -->|Manual corrections| F
```

Gemini proposes events tied to message IDs. The [server route](app/api/analyse/route.ts) validates inputs and model output. The [order engine](lib/engine.ts) reconstructs each state, calculates amounts in integer santim and reserves payment verification for the merchant. The browser can replay an existing order without another model request.

| Looking for | Start here |
| --- | --- |
| Language switch, themes and deep links | [App entry](app/page.tsx), [labels](lib/labels.ts) and [design tokens](app/style.css) |
| Interactive demo and pointer response | [Landing page](components/landing.tsx) and [motion](components/motion.tsx) |
| Replay, evidence and correction | [Workspace editor](components/editor.tsx) and [order view](components/order.tsx) |
| AI instructions and sample conversations | [Prompt](lib/prompt.ts), [local grammar](lib/rules.ts) and [samples](lib/samples.ts) |
| Invoices, inventory and analytics | [PDF](components/invoice.tsx), [records](components/records.tsx) and [charts](components/analytics.tsx) |
| Reproduce evaluation results | [Dataset](lib/dataset.ts), [method](docs/evaluation.md) and [tests](tests) |

## Environment

| Variable | Purpose |
| --- | --- |
| GEMINI_API_KEY | Optional server-only credential for live chat, screenshot and evaluation requests |
| GOOGLE_API_KEY | Optional fallback when GEMINI_API_KEY is empty. Use only one dedicated Gemini key. |
| GEMINI_MODEL | Optional model override. Defaults to gemini-3.5-flash |
| NEXT_PUBLIC_GITHUB_URL | Optional override for the public repository link |

For local live analysis, stop the server and run `node scripts/setup-gemini.mjs` in CMD. It prompts privately and writes to the ignored `.env.local` file. Restart the server. On Vercel set `GEMINI_API_KEY` for Production in project settings and redeploy. Keep the key out of browser code, commits and screenshots. See [.env.example](.env.example) and the [deployment guide](docs/deployment.md).

## Quality and responsible AI

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Use `npm run e2e` with Chromium and a running preview. See the [review log](docs/review.md) for the actual checks and execution environment.

The fixed [30-case dataset](lib/dataset.ts) passed 30/30 deterministic order checks. **Live Gemini accuracy has not been evaluated.** See [evaluation methodology](docs/evaluation.md). Sample scripts and synthetic SDK fixtures are separate from live output.

Local storage is device-specific and unencrypted. Approve external processing only after reviewing the text or image. Masking is best effort. Check payment claims independently. Invoices are commercial summaries. No official tax certification is claimed.

## Scope and next steps

The main limits are partial localization of advanced controls, a deliberately narrow local parser, per-browser persistence and instance-local request limits. Future priorities are consent-based field testing, broader local language coverage, shared abuse prevention and authenticated multi-device storage.

[Architecture](docs/architecture.md) · [Prompts](docs/prompts.md) · [Privacy](docs/privacy.md) · [Limitations](docs/limitations.md) · [Sample data](lib/samples.ts) · [Submission](docs/submission.md) · [AI journey](docs/ai-journey.md) · [Recording scripts](docs/demo-script.md)
