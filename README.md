![NEGADÉ AI wordmark and tagline](docs/banner.svg)

# NEGADÉ AI · ነጋዴ

**Turn a chat into an order.** NEGADÉ AI follows changes across an English, Amharic or mixed-language conversation. AI Mode summarizes the latest order, flags missing details and drafts a reply. The merchant verifies payments and approves the invoice.

AIGen Hackathon 2026 · Ethiopia · Local Business & Commerce

Built by **Nahom Tesfaye**

**[Open the live app](https://negade-ai.vercel.app)** · [Judge login and demo access](https://negade-ai.vercel.app/login) · [Explore AI replies](https://negade-ai.vercel.app/#ai) · [Try a prepared order](https://negade-ai.vercel.app/workspace?demo=0) · [Paste a conversation](https://negade-ai.vercel.app/paste?new=1) · [Run the evaluation](https://negade-ai.vercel.app/evaluation)

ነጋዴ AI በአማርኛና በእንግሊዝኛ የተጻፉ የደንበኞችን መልዕክቶች ወደ ትዕዛዝና ደረሰኝ ይቀይራል። [የልብስ ሱቁን ምሳሌ ይክፈቱ](https://negade-ai.vercel.app/workspace?demo=0&lang=am&theme=dark)። የዋጋውን ምንጭ ለማየት ዋጋውን ይጫኑ። ደንበኛው ገንዘብ እንደላከ ሲገልጽ ክፍያው የሚመዘገበው ነጋዴው ካረጋገጠ በኋላ ነው።

| Interface | Dark | Light |
| --- | --- | --- |
| English | [Open dark](https://negade-ai.vercel.app/?lang=en&theme=dark) | [Open light](https://negade-ai.vercel.app/?lang=en&theme=light) |
| አማርኛ | [ጨለማ ገጽታ](https://negade-ai.vercel.app/?lang=am&theme=dark) | [ብርሃን ገጽታ](https://negade-ai.vercel.app/?lang=am&theme=light) |

## The problem

An order in a Telegram or WhatsApp thread can change several times. A buyer swaps a colour, changes delivery to pickup and sends a payment claim in Amharic. A merchant still needs to know what to pack, what to charge and what actually arrived in the account.

NEGADÉ AI reconstructs an editable order from those messages, keeping the source beside the amount. English, Amharic and mixed chat are supported. Import is manual, with no linked messaging accounts.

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

## What works

- Eight in-memory sample businesses with prepared, replayable steps, catalogue data and interactive order editing.
- Personal workspace with browser storage, undo and redo, order search, invoice preview, export and keyboard commands. Use Ctrl or Cmd + K.
- Time Machine with replay, speed, comparison and per-message changes. Hover or focus a timeline step to preview its value. Click or press Enter to move to it.
- [English and Amharic order rules](lib/rules.ts) run in your browser. Paste the example below, then choose **Create order**.
- Seller prices, incoming payment claims and merchant-verified receipts stay separate. Resolve missing prices and unclear corrections before exporting.
- Sales analytics, inventory suggestions and separate confirmation of payments and stock deductions.

```text
Customer: I need 3 black hoodies.
Seller: 1,200 birr each.
Customer: Actually make one of them white.
Customer: I’ll pick them up myself.
Customer: 1000 ብር ልኬያለሁ
```


## Try the 800 birr correction

Choose **Try the 800 birr correction** on the first screen to edit a fresh follow-up. The quick check runs local rules against one fixed opening message. The eight shop replays use prepared steps. For a live test with arbitrary supported messages, open **Paste my chat**. [30-second demo script](docs/demo-script.md)

Paste these two messages into a new order.

~~~text
Three bags at 800 birr each, please.
ሁለት ብቻ
~~~

The estimate changes from 2,400 to 1,600 birr. Select the change to see its source. Because the customer supplied the price, the merchant must approve it or enter a price before sharing an invoice. A seller can also add a separate message such as “Seller: 800 birr each”. A payment claim still requires separate verification.

Open **Order tests** to run written checks by category or compare two timed sample tasks. [Trial instructions](docs/evaluation.md) explain what the results can support.

## Working with real messages

Use one message per line. Label prices and fees with **Seller:** or **ሻጭ:**. Unlabelled lines count as customer messages. For two or more products, specify the price per product. Use **Seller: 250 per bag, 40 per pen**. A bare seller quote for one product is treated as a unit price. Check the interpretation before sharing a bill.

Choose a product to resolve an unclear quantity or quoted unit price. Select a highlighted message to see its source. Edit a line or enter the correct product and amount manually when wording is unfamiliar. Dismiss a request only after confirming it needs no further action.

## Full conversation analysis

Judges can open **AI Mode** and owners can open **Analyze chat with GPT** in **Paste my chat**. Remove sensitive details, confirm permission to share the full conversation with OpenAI and select **Analyze with AI**. Review the order summary, estimated balance and editable reply. Creating orders, approving prices and verifying payment remain local. See [setup and cost limits](docs/gpt.md).

## Five-day development timeline

This five-day plan groups completed work by milestone. The repository records commits on 24–25 December 2026.

| Day | Goal | What changed |
| --- | --- | --- |
| 1 | Understand the merchant’s problem | Mapped how an order changes in an Ethiopian shop’s chat. Used bilingual examples to define what the merchant needs to see, from a corrected quantity to the difference between a reported transfer and a verified payment. |
| 2 | Build the order and invoice | Built an editable order with prices linked to the seller’s messages. Added step-by-step replay, totals calculated in santim and downloadable PDF invoices. |
| 3 | Make the workflow easy to try | Expanded the demo to eight shops, added English and Amharic views, and improved mobile controls, light and dark themes, inventory and sales summaries. |
| 4 | Give the AI the full conversation | Replaced single-message classification and fixed replies with GPT analysis of the whole chat. The merchant can review substitutions, cancellations, payment claims and delivery changes, then edit a suggested reply. |
| 5 | Test and publish for judges | Deployed to Vercel, added shared-key Judge Mode and kept the public demos available. Ran 184 automated tests and checked two fictional chats with live GPT. A missed phone number in the handbag example led to an extra delivery check. |

**Try the final milestone.** Open [Judge Mode](https://negade-ai.vercel.app/login) with the key provided separately. Find **AI Mode** on the homepage or in the workspace, review a fictional conversation, confirm permission to share it and choose **Analyze with AI**. [See the test results](docs/evaluation.md#full-conversation-analysis-and-judge-access).

## Run locally

From the folder containing package.json, run the following commands with Node.js and npm installed.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No provider accounts or keys are required. [Deployment notes](docs/deployment.md) describe the production build and checks.

## How it works

- [Order processing](docs/architecture.md) covers message parsing, corrections, evidence and invoice totals.
- [Testing](docs/evaluation.md) explains what the 50 example conversations measure.
- [Storage](docs/privacy.md) and [limitations](docs/limitations.md) cover device access, backups and review.
- [Watch the 30-second walkthrough](public/negade-demo-v2.mp4).

This is an editable order and invoice prototype. Always check your own payment records before confirming funds.
