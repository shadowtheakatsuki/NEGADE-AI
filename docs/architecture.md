# Architecture

```mermaid
flowchart TD
 A[Customer conversation] --> B[Input validation]
 B -->|Screenshot with consent| C[Gemini multimodal transcription]
 C --> D[Merchant transcript review]
 B -->|Text| D
 D -->|Consent and optional masking| E[Gemini structured order events]
 E --> F[Zod schema and source ID checks]
 D -->|Local grammar| G[Local events]
 F --> H[Deterministic calculation in santim]
 G --> H
 S[Prepared sample steps] --> H
 H --> I[Timeline and evidence]
 I --> J[User review]
 J -->|Correction or receipt verification| H
 J --> K[Invoice and business records]
 K --> L[Browser storage for personal records]
 K --> M[Explicit stock confirmation]
```

## Boundaries

- The client switches between views with the History API. Next rewrites the named routes to the same App Router shell. Keys never reach the provider in app/page.tsx.
- GET /api/analyse exposes configuration presence, model identifier and prompt version. POST accepts either a messages array or a base64 raster image and MIME type. Inputs are bounded before decoding. The Node runtime checks image metadata with Sharp. The model receives a system instruction and the reviewed material.
- The server validates strict Zod shapes and rejects unknown source IDs. lib/engine.ts attaches each event to its source in transcript order, even if the model returned events in another order. The pair of message ID and action index identifies an event within an analysis. No model-generated HTML or code is executed.
- The reducer reconstructs fresh snapshots from the ordered steps. Displayed times are ingestion or sample times. Preserving transcript order is important. Re-analysis replaces previous non-merchant proposals. Check corrections again if the underlying interpretation changed.
- Unpriced items require review. The reducer keeps integer amounts in santim. Discounts are fixed amounts and apply before delivery. A cancelled order retains its lines for inspection and has zero payable value. A customer claim never decreases due. A merchant confirmation consumes reported funds up to the amount verified. Check refunds outside the app.
- Sample state is in memory. Personal workspace data uses the negade.v1 localStorage key. Settings, catalogue, orders and the applied-stock flag share one snapshot. Each confirmed deduction locks the order. For multiple devices this needs transactional backend storage.

## Modules

| Path | Responsibility |
| --- | --- |
| lib/engine.ts | Event schema, reducer, evidence indexes and money |
| lib/rules.ts, lib/samples.ts | Limited grammar and prepared demonstrations |
| lib/dataset.ts, components/lab.tsx | Reference data, measurement and export |
| lib/prompt.ts, app/api/analyse | Model instructions and server boundary |
| components/editor.tsx, order.tsx | Timeline, input, confirmation and review |
| components/invoice.tsx | Print, share and canvas-to-PDF |
| components/records.tsx, analytics.tsx | Local business tools |
