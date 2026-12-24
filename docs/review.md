# Launch review · 24 December 2026

These are subjective design judgments after the polishing pass, on a ten-point scale. The automated checks below are separate measurements.

| Category | Score | Finding |
| --- | ---: | --- |
| Visual identity | 8 | The folded N, woven mark, dark field and torn receipt are distinctive. The records pages carry less of that identity. |
| Typography | 8 | Tabular figures and local Ethiopic glyphs are clear. Secondary receipt text gets small on narrow phones. |
| Spacing | 7 | Compact panels keep the timeline close. Long item names and many corrections require scrolling. |
| Colour consistency | 8 | Lime indicates action, amber indicates review. Light mode retains a paper invoice. |
| Layout composition | 8 | The hero demonstrates a transaction immediately. The lower feature gallery is denser and more repetitive. |
| Animation quality | 7 | Playback, quantity changes, timed guidance and insertion states work. Connector placement is schematic. |
| Microinteractions | 7 | Field evidence, comparison, keyboard actions and verification are useful. Some confirmations rely on native dialogs. |
| Mobile responsiveness | 8 | Single-panel tabs and bottom navigation avoid page overflow. Timeline controls can sit below the first viewport. |
| Accessibility | 6 | Keyboard support, reduced motion and focus styles are present. Small icon targets, screen readers and real mobile keyboards need work. |
| Product clarity | 8 | The first sample explains a split order and a payment claim. Demo versus live processing still requires attention to the labels. |
| Emotional impact | 7 | The order changing beside the conversation is memorable. Empty personal analytics are sparse. |
| Originality | 8 | Source-linked commerce replay in a bilingual merchant workflow is the strongest idea. |
| Backend integration | 6 | The SDK, upload route, source checks and schema are implemented. No live provider result or distributed quota system was verified. |
| Error handling | 7 | Recovery works for invalid images, missing credentials and invalid amounts. Some advanced errors are English only. |
| Hackathon competitiveness | 7 | A complete sample flow and inspectable lab make the idea easy to judge. Live model evidence and merchant field data remain the largest gaps. |

## Changes made after inspection

- Reserved receipt height, improved headline tracking and extended the active bubble toward the connector.
- Made running totals visible near the order ID. Added a phone timeline jump and corrected the selected-message scroll calculation.
- Renamed a class that conflicted with Tailwind visibility. Corrected the outdated timeline position after appending edits.
- Added record column headings, stock indicators, a miniature receipt, payment progress and local analysis for new transcripts.
- Added an independent evidence check for monetary numbers. Missing or unsupported evidence produces a review issue.

## Verification scope

Windows, Node 22.18, Next 16.5.3 and Playwright with Chrome for Testing headless 131 over local CDP. The sandbox denied normal Node child process launches. The browser used a temporary test profile, single-process mode and disabled JIT. The local driver directly invoked the same workflow, layout and interaction functions the Playwright specs import. Unit tests ran with Node after TypeScript compilation. No live credentials, external data, Lighthouse, physical-device tests or independent reviewers were used.

- Strict TypeScript, ESLint and a production webpack build passed.
- 43 core tests passed, including 30 reference orders. One additional SDK boundary test used mocked HTTP for successful and malformed text, image and verification responses.
- Merchant workflow covered sample switches, navigation, timeline control, quantity editing, evidence, undo/redo, comparison, independent payment confirmation, analytics, stock, ambiguity resolution, PDF, local parsing, persistence, API failure recovery, commands, CSV, lab execution, order cancellation and offline sample replay.
- Responsive checks used 360, 390, 430, 768, 1024, 1440 and 1920 pixel widths. Both themes and locales on the landing page and editor yielded 56 horizontal-overflow checks. Additional screenshots covered the landing sections, each sidebar destination, invoice, evidence, screenshot preview and empty state.
- The interface test exercised autoplay, pause, the before/after example, mini tools, manual item creation, price adjustment, delivery, product creation, settings, invoice navigation, a lab case, guided tour, sidebar and deletion of a synthetic test workspace.
- Keyless HTTP checks covered content type, duplicate IDs, sender validation, unsupported MIME type, message length, missing configuration and rate limits. A deliberate 503 appeared in the browser console during the recovery test.
- PDFium rendered the generated Amharic coffee PDF for visual inspection. The data and font were readable. PDF accessibility and paper print output were not audited.

This is targeted coverage. Not every action permutation or device capability has been exercised. See [limitations](limitations.md).
