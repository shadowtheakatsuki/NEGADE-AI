**Historical draft.** This describes an earlier prototype. The current version processes pasted text with local rules. See the [current walkthrough](../README.md) and [evaluation guide](evaluation.md) for what to demonstrate.

# NEGADÉ AI · ነጋዴ

**AIGen Hackathon 2026 · Local Business & Commerce · Ethiopia**

Built by Nahom Tesfaye

[Live app](https://negade-ai.vercel.app) · [Demo workspace](https://negade-ai.vercel.app/workspace?demo=0) · [GitHub](https://github.com/shadowtheakatsuki/NEGADE-AI) · [Evaluation](https://negade-ai.vercel.app/evaluation)

## Short description

Turn a changing English or Amharic customer chat into an editable order and birr invoice. Replay any change, trace a price to its message and decide which payments to verify.

## Problem and local relevance

An Ethiopian merchant might quote a price in English, receive a colour correction in Amharic and get a transfer claim in the same thread. The last message alone rarely tells the whole story. Retyping an order by hand can lose the original price, count a cancelled item or mistake a claim for received money.

## Product

NEGADÉ accepts pasted messages and chat screenshots. Merchants review speaker labels, redact details and choose when to send data to Gemini. Structured events reconstruct the order one message at a time. Merchants can scrub history without calling the model again, compare two points in time and inspect source messages. A correction becomes another entry in the history. Once reviewed, the order can become a printable invoice, a confirmed sale and an explicitly approved stock deduction.

## Innovation and implementation

The model proposes changes. A separate TypeScript reducer calculates in integer santim. Evidence comes directly from the transcript. A customer cannot confirm a payment. In the clothing example a reported 1,000 ETB transfer leaves 3,600 ETB due until a merchant confirms receipt. The interface shows the conditional balance of 2,600 ETB separately.

The Next.js app uses React, Motion, local fonts, Recharts, Zod, the Google Gen AI SDK and jsPDF. The configured default is Gemini 3.5 Flash. Codex assisted implementation and testing. The live model has not been evaluated in this build session. Eight prepared business examples and a small offline parser require no key.

## Impact and measurement

The aim is to reduce re-entry and help small businesses identify changes before dispatch. Evaluate that claim in a future merchant pilot by comparing time to confirmed order, unresolved corrections and discrepancies against independently reviewed orders. No customer interviews, savings figures or field results are claimed.

## Challenges and scale

Ambiguous references and mixed-language price changes require explicit review. Payment trust, mobile comparison and Ethiopic invoice rendering required separate design decisions. Current storage is per browser. Scaling beyond a demo requires authenticated multi-device sync, transactional stock reservations, shared rate limiting and an independently annotated multilingual evaluation set.

## Submission checklist

- Open the public site and repository from a signed-out browser. Confirm the README links resolve and the deployment matches the intended revision.
- Verify the eight demos on a clean browser. Check the local calculation lab and show live results only after actually running them.
- Record the walkthrough in [demo-script.md](demo-script.md).
