# How NEGADÉ builds an order

The editor splits pasted text by line and retains the source text, sender and message order. It recognises customer and seller labels in English or Amharic. Unlabelled text is treated as customer input.

The [parser](../lib/rules.ts) reads new messages against the products already present. It emits proposed changes or asks for review. The landing page correction box, the editor and the order tests use this same logic. The eight sample replays use authored actions so the demonstration can step through each change consistently.

The [order engine](../lib/engine.ts) replays actions in sequence and records a source for each quantity and price. It calculates amounts in integer santim. A colour split carries over the previous unit price. A pickup request clears delivery fees. A cancelled order has no balance due. Reported payments become confirmed only through an explicit merchant verification.

The [invoice panel](../components/invoice.tsx) limits sharing to the latest uncancelled order with products and no unresolved issues. The interface supports reduced motion, two languages and two colour themes.
