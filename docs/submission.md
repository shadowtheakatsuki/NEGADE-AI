# NEGADÉ AI · ነጋዴ

**AIGen Hackathon 2026 · Local Business & Commerce · Ethiopia**

Built by Nahom Tesfaye

[Live app](https://negade-ai.vercel.app) · [Try AI replies](https://negade-ai.vercel.app/#ai) · [Demo workspace](https://negade-ai.vercel.app/workspace?demo=0) · [GitHub](https://github.com/shadowtheakatsuki/NEGADE-AI) · [Evaluation](https://negade-ai.vercel.app/evaluation)

## Short description

Turn a changing English or Amharic customer chat into an editable order and birr invoice. GPT can highlight a payment claim or an unclear quantity. Edit the suggested question in either language, then verify the details before invoicing.

## Problem and local relevance

An Ethiopian merchant might quote a price in English, receive a colour correction in Amharic and get a transfer claim in the same thread. The last message alone rarely tells the whole story. Retyping an order by hand can lose the original price, count a cancelled item or mistake a claim for received money.

## What to try

Start a blank order and paste “Three bags at 800 birr each, please.” followed on the next line by “ሁለት ብቻ”. The second message means “just two”. The change receipt shows the original message and the 800 birr difference. Because the customer supplied the price, the 1,600 birr estimate needs merchant approval. Add “I paid 1600” after approval. The invoice keeps the balance open until the merchant verifies receipt independently.

For a harder test, start with a bag and a cap and ask for “just two”. The app asks which product to change. The trader can edit a suggested question and copy it into their messaging app.

## How it works

The prototype runs deterministic TypeScript rules in the browser. The order engine uses integer santim, keeps evidence for amounts and quantities, and rebuilds the order one message at a time. Similar spelling can trigger a review suggestion. It never authorises a financial change. Codex assisted development and testing.

The eight example replays use prepared steps. Pasting new text uses the local parser. The app does not import screenshots, read Telegram or WhatsApp accounts or check bank transactions. With permission, GPT-6 Luna reviews the full chat for corrections, payment claims, delivery changes and missing details, then drafts a reply. The analysis leaves order and payment records unchanged.

## Evidence and limits

[Order tests](evaluation.md) compares 50 written examples with known results. Two timed tasks let a participant try manual and assisted order entry. No independent merchant study is included. The impact on error rates and time per order remains to be measured with willing traders and unfamiliar transcripts.

[Demo script](demo-script.md) · [Architecture](architecture.md) · [Privacy](privacy.md) · [Limitations](limitations.md)
