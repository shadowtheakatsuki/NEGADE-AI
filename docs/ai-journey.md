# Prompting journey · 24 December 2026
One working session. The human brief named NEGADÉ AI, specified the Ethiopian merchant use case, stack, brand palette, sample dialogue, priority order, credit and no-publication boundary. Its implementation directive was “Implement the actual application.” The same brief supplied the later critique prompt “Now act as an extremely critical senior product designer and frontend engineer reviewing this application before a major product launch.” These are excerpts, not separate interactions.

## Environment
Codex inspected the Windows workspace. No existing NEGADÉ project was apparent. Node 22.18 was present, npm was located alongside Node but missing from PATH. Permanent directories rejected creation. Used the writable per-user Temp folder. npm defaulted to offline and direct npm install failed. Prepared an isolated offline cache of public registry artifacts. No Gemini key detected.
## Design decisions
Build around an interactive receipt with a physical tear edge on a dark chat surface. Share a single event reducer between the sample, merchant editor, playback and lab. Keep verified payments outside model vocabulary. Use a local browser workspace to avoid sign-up and sample contamination.

## Implementation
Codex wrote the reducer, four sample scripts, prompts, server route, bilingual interface, PDF renderer, merchant tools and scenario set. Prompt source is lib/prompt.ts, including examples. No separate AI was asked to generate test results. Gemini was not called with a live key.
npm metadata cache needed the expected request header. Child process creation failed for TypeScript CLI and tsx, so Next uses worker threads and the TypeScript API. For local unit checks, compiled TypeScript with tsc and executed the emitted tests with Node.
## Browser investigation
Installed Chrome could not open its normal process channels inside the sandbox. Chromium headless 159 stopped on a Mojo channel error. A dedicated Chrome for Testing headless 131 instance with JIT disabled worked with Playwright over loopback CDP. The first landing review showed receipt layout shift and a detached connector. Increased receipt reserves and aligned the active chat bubble. Found and corrected an off-by-one jump after editing, where the player used the old timeline length. Added a local rules option to keep new-chat analysis useful without credentials.
## Verification
Checked 39 initial unit cases, an end-to-end merchant workflow and a 56-combination responsive matrix. The first matrix attempt hit an ambiguous alert selector shared with Next’s route announcer. Scoped the check to the dialog and reran. Visually inspected desktop and mobile captures, plus the Amharic PDF rasterized with PDFium.

## Final review and handoff

The next checks covered amount evidence, duplicate events, ambiguity and invalid payments. The first ambiguity test accidentally used a literal backslash-n instead of a line break and was corrected. The SDK boundary test replaced HTTP with synthetic responses, including malformed source IDs and an attempted model payment verification. All 43 domain tests and the SDK test passed.

The independent interaction script exposed a real visibility conflict between the Tailwind collapse utility and the sidebar button. Renamed the class, corrected the message scroll offset, added a resize observer and checked the guided tour and manual order path again. Polished the feature gallery with stock segments, a receipt, a payment progress bar and correction totals. Rebuilt, reran the workflow, layout and interaction functions on the production server, and recaptured screenshots. All three functions passed. The keyless HTTP tests were run separately so they would not consume the preview rate limit.

The initial brief requested deployment preparation only. Codex initialized a local Git repository, prepared a source archive and left external publication and submission untouched.

## Motion polish and version control

The follow-up request asked for cleaner pointer and hover interactions and authorized publishing the source to a new public GitHub repository. Codex added spring motion to the woven background, localized highlights to the feature cards, and traced hovered invoice lines to their actual source bubbles. The timeline can preview an event by pointer or keyboard without seeking. A review screenshot exposed a misleading zero on unpriced previews, which now show “Price pending”. The new browser test exercises pointer and keyboard interaction, reduced motion and the distinction between previewing and changing playback.

## Screenshot diagnosis and bilingual review

The owner asked to fix the Gemini problem visible in a screenshot, make the background interactive and provide English and Amharic with light and dark modes. The screenshot showed two missing-configuration messages on an already analysed sample. There was no local API key. Codex separated three states in the editor. Existing data opens an order review, pending lines offer a limited local parser, and live submission requires both server configuration and a separate user action. Added a terminal helper for private local setup and a server test for the alternate environment variable.

The client now accepts shared language and theme parameters. The hero's woven paths respond to the pointer and return to rest. The browser reported different hydrated styles under reduced motion. Passing identical initial motion values and skipping pointer animation for reduced motion removed the warning. One repeat motion test inherited Amharic from the preceding session and looked for the English preview label. Explicit locale and theme parameters made this test independent of saved preferences.

## Hosting and documentation

The owner then authorized a Vercel deployment and requested a fuller repository explanation. The connected GitHub account could read the public repository but lacked write permission. Codex deployed the runtime files to Vercel directly, excluding local configuration, screenshots and test artifacts. Vercel assigned the production alias to the first build. The hosted status endpoint reported no configured key. No live evaluation or credit purchase was performed.

The browser's deletion test caught a state update that wrote a blank store after deleting local data. Codex removed that state update and extended the test to cover the language, theme and lab data as well. The second production deployment includes the fix. Added the live links, a walkthrough in the README, Windows CMD commands, a mode comparison, release instructions and screenshots from the browser runs.

## More examples for a first visit

The owner asked to “add more example chats” so judges could understand the product quickly. Codex wrote four more prepared conversations, taking the total to eight. The new stories show an Amharic quantity change, an order-level discount, a mixed-language size exchange and a full cancellation. The sample selector presents the business and the change side by side. The homepage shows an explanation for each replay step and calculates before-and-after amounts from actual order snapshots.

The first mobile pass showed how little space was left for the replay header at 360 pixels. The small layout now groups the sample number with the Next chat button. The empty paste screen offers sample shortcuts in three language styles. A browser test checks the eight end states, quotation links, four new workspace URLs, the paste shortcut, switching, and phone overflow with no analysis POSTs. These scripts remain separate from the 30 evaluation cases.
