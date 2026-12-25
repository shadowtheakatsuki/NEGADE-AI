# How NEGADÉ builds an order

The editor splits pasted text by line and retains the source text, sender and message order. It recognises customer and seller labels in English or Amharic. Unlabelled text is treated as customer input.

The [parser](../lib/rules.ts) reads new messages against the products already present. It emits proposed changes or asks for review. The landing page correction box, the editor and the order tests use this same logic. The eight sample replays use authored actions so the demonstration can step through each change consistently.

The [order engine](../lib/engine.ts) replays actions in sequence and records a source for each quantity and price. It calculates amounts in integer santim. A colour split carries over the previous unit price. A pickup request clears delivery fees. A cancelled order has no balance due. Reported payments become confirmed only through an explicit merchant verification.

The [invoice panel](../components/invoice.tsx) limits sharing to the latest uncancelled order with products and no unresolved issues. The interface supports reduced motion, two languages and two colour themes.

## Corrections and estimates

The browser normalises number words, selected transliterations and Ethiopic numerals. A quantity followed by “ብቻ” can target a single product. A named correction uses product matching. An ambiguous reference requests a choice and offers a question the merchant can copy. A one-character spelling difference from a supported quantity modifier can prompt review. Similarity alone cannot modify an order.

An explicit customer unit quote is stored separately from the seller price, along with its message reference. The estimate uses it only for previews. Accepted prices, payments, stock and invoices use the order engine. A new seller price or manual approval supersedes the proposal. The before-and-after comparison uses adjacent order snapshots and shows the message responsible for the change. It is a change in the order amount, not a measured financial saving.

## Revisions and repeated claims

Rebuilding a changed message retains prior steps and reinterprets subsequent chat lines. Explicit manual prices and quantities keep their product targets. A missing target requests review. Quote approvals carry a reference to their source message. Changing that source calls for another review. Earlier decisions affected by a rebuild do not silently reconfirm an order. Once a transfer is verified, history editing is locked. Append a correction instead.

An identical text or another report of the same amount can represent the same transfer. Repeated amounts prompt review instead of accumulating more claimed funds. For genuinely separate equal instalments the merchant must reconcile each transfer. Verification still requires the merchant to check the payment record.
