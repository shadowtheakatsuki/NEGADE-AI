![NEGADÉ AI wordmark and tagline](docs/banner.svg)

# NEGADÉ AI · ነጋዴ

**From conversation to commerce.** Your customers chat. NEGADÉ handles the rest.

AIGen Hackathon 2026 · Ethiopia · Local Business & Commerce

Built by **Nahom Tesfaye**

![Hovering the white hoodie shows the customer’s colour correction](docs/screens/pointer-invoice.png)

## The problem

An order in a Telegram or WhatsApp thread can change several times. A buyer swaps a colour, changes delivery to pickup and sends a payment claim in Amharic. A merchant still needs to know what to pack, what to charge and what actually arrived in the account.

NEGADÉ reconstructs an editable order from those messages, keeping the source beside the amount. English, Amharic and mixed chat are supported. Import is manual, with no linked messaging accounts.

## First run

```sh
npm ci
npm run dev
```

Use Node 22.18 and npm. Open [the local app](http://localhost:3000) and choose **Try Live Demo**. No account or API key is required for the examples.

1. Replay the clothing order. One of three black hoodies changes to white.
2. Select a price. The original seller message explains the 1,200 ETB unit price.
3. Compare the 3,600 ETB total with the conditional 2,600 ETB balance. Reported transfers remain unverified.
4. Open Samples → Electronics and resolve “Make it four.” Choose the cables to see a 2,900 ETB order.
5. Select the coffee sample and switch to Amharic for a printable PDF.
6. Open the [evaluation lab](http://localhost:3000/evaluation) and run the calculation checks.

![Source evidence in the workspace](docs/screens/evidence.png)

<img src="docs/screens/mobile.png" width="270" alt="Mobile landing experience"/> <img src="docs/screens/invoice-phone.png" width="270" alt="Mobile invoice preview"/> <img src="docs/screens/workspace-am.png" width="270" alt="Amharic light workspace"/>

## What works

- Four in-memory sample businesses with prepared, replayable steps, catalogue data and interactive order editing.
- Personal workspace with browser storage, undo and redo, order search, invoice preview, export and keyboard commands. Use Ctrl or Cmd + K.
- Time Machine with replay, speed, comparison and per-message changes. Hover or focus a timeline step to preview its value. Click or press Enter to move to it.
- A small, explicit [local grammar](lib/rules.ts) can analyse a new chat without a key. Try the five-line example below, then choose Analyse → Analyse locally.
- Optional server-side Gemini extraction and screenshot transcription with crop, rotate and transcript review.
- Sales analytics, inventory suggestions and separate confirmation of payments and stock deductions.

```text
Customer: I need 3 black hoodies.
Seller: 1,200 birr each.
Customer: Actually make one of them white.
Customer: I’ll pick them up myself.
Customer: 1000 ብር ልኬያለሁ
```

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

The model proposes events tied to message IDs. The reducer calculates money in integer santim. The model schema excludes payment verification. Messages are treated as untrusted input. Review every generated order before relying on it.

## Environment

| Variable | Purpose |
| --- | --- |
| GEMINI_API_KEY | Optional server-only credential for live chat, screenshot and evaluation requests |
| GEMINI_MODEL | Optional model override. Defaults to gemini-3.5-flash |
| NEXT_PUBLIC_GITHUB_URL | Optional public link in navigation and footer |

See [.env.example](.env.example). Never commit .env.local. Read the [setup and Vercel handoff](docs/deployment.md).

## Quality and responsible AI

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Use `npm run e2e` with Chromium and a running preview. See the [review log](docs/review.md) for the actual checks and execution environment.

The fixed [30-case dataset](lib/dataset.ts) passed 30/30 deterministic order checks. **Live Gemini accuracy has not been evaluated.** See [evaluation methodology](docs/evaluation.md). Sample scripts and synthetic SDK fixtures are separate from live output.

Local storage is device-specific and unencrypted. Approve external processing only after reviewing the text or image. Masking is best effort. Check payment claims independently. Invoices are commercial summaries. No official tax certification is claimed.

## Scope and next steps

The main limits are partial localization of advanced controls, a deliberately narrow local parser, per-browser persistence and instance-local request limits. Future priorities are consent-based field testing, broader local language coverage, shared abuse prevention and authenticated multi-device storage.

[Architecture](docs/architecture.md) · [Prompts](docs/prompts.md) · [Privacy](docs/privacy.md) · [Limitations](docs/limitations.md) · [Sample data](lib/samples.ts) · [Submission](docs/submission.md) · [AI journey](docs/ai-journey.md) · [Recording scripts](docs/demo-script.md)
