# Order tests

Open **Order tests** and select **Run all 50**. The browser parses each example from its raw chat, rebuilds the order and compares the result against the expected products, quantities, unit prices, totals, delivery, discount, payment claim, cancellation and review status. You can inspect a case or export the results as JSON.

The examples are hand-written checks for supported patterns. The match rate describes these examples only. The separate automated tests in tests/orders.test.ts also check each stage of all eight demos, corrections, duplicate messages and ambiguous prices.

## What the numbers mean

Ten groups contain five hand-written cases each. Use the group buttons to run just one group. Each case contributes its latest result. A failed run counts as a mismatch. The payment column compares reported and confirmed amounts. The calculation column checks arithmetic separately from the exact order. The language groups describe these examples only.

## Run a small merchant pilot

1. Ask a willing trader for permission. Use the supplied fictional tasks and avoid customer information. Explain that this compares two short tasks, and that stopping is fine.
2. Open **Order tests → Try a timed merchant task**. On the same device, have the participant complete both tasks without coaching. The tool varies the order of the two chats and the assisted condition. The clock runs from opening a chat to submitting the amount.
3. If the participant agrees, download the session JSON before closing the page. It contains task identifiers, response times, answers, correctness and the assisted condition. It contains no customer chats or participant names. Clear the session before the next trial.
4. Ask what felt confusing and which correction they would want to make themselves. Collect voluntary feedback separately. Count actual participants separately from repeat sessions.
5. Report both timing and correctness, including failures and task order. Each participant sees two different tasks. A small convenience sample does not establish typical savings, adoption, or accuracy. The tool cannot verify a participant's occupation.

Automated browser checks also exercise the trial interface. Never count them as participant sessions.

## Reproduce the checks

Use a fresh browser profile with no private orders. The browser suite clears storage on its test origin. Start a local production server after installing the locked dependencies and running the build. With Playwright Chromium installed, run the browser suite in another terminal. Use PREVIEW_URL when the origin differs from the default local port 3000.

~~~sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
~~~

~~~sh
npm run e2e
~~~

Each category button runs five cases. The results export includes expected and actual output, matched counts, errors and denominators. Unrun cases do not count as passes. The ten categories include dedicated cancellation and payment checks. The overall payment metric includes chats without a transfer, so check the payment group separately.

The impact tests cover buyer proposals, exact and ambiguous corrections, seller overrides, duplicate claims, manual edits and verification locks. The browser audit exercises keyboard activation, Escape and focus return, an editable clarification, actual PDF download, payment verification, manual price preservation, exports and outgoing request checks.

### Baseline and scope

The initial check on 70d7c80 produced a two-bag estimate and the correct approved invoice. It also exposed a read-only clarification, manual edits being discarded by chat rebuilds, and a repeated transfer report counted twice after rewording. These are regression cases in this update. Automated checks and the scripted task comparison provide no independent merchant adoption data.

## Local verification on 25 December 2026

The baseline was commit 70d7c80. The results below cover the updated local build. They do not establish which version is live.

| Check | Result | Scope |
| --- | --- | --- |
| Node tests | 173 passed, 0 failed, 0 skipped | All TypeScript test files, transpiled with the TypeScript API and run with Node's test runner |
| Order arithmetic | 120 of 120 | One of the 173 tests checks five products, three prices, four corrections and two fulfilment modes against independently specified santim amounts |
| Browser scenarios | 9 passed, 0 failed | Existing Playwright helpers and the new audit executed against the local production server using a separate Chromium 131 profile over CDP |
| Layout combinations | 56 passed, 0 failed | Included in the browser scenarios. Home and workspace, two languages, two themes, seven widths from 360 to 1920 pixels |
| Evaluation examples | 50 matched, 0 mismatches | Ten hand-written groups. Matches are also exercised by other tests |
| API | 2 checks passed | Local mode reported by GET and POST refused with HTTP 405 |
| Build, type checks, lint | Passed | Next.js production build, TypeScript and ESLint |

The browser audit checked a minimum 4.5 to 1 text contrast ratio on the main action in both themes and on the light change receipt, review badge and invoice. This covers selected surfaces only. The same scenario verified the invoice text and a non-empty PDF download with a PDF signature. The browser recorded no transcript request, form POST or third-party HTTP request during that scenario. This does not constitute a full security audit. Mobile checks used simulated viewport sizes. Physical phones and independent translation review remain untested.

No independent participant sessions were conducted in this review. There are no participant mistakes, feedback or measured time savings to report. Test counts overlap and should not be added together.

## Follow-up verification for the theme switch and optional GPT helper

All 178 unit tests and 10 Chromium browser scenarios passed on the updated local build, including the 56 layout combinations. The production build, ESLint, TypeScript and local API checks passed. The switch was exercised by keyboard from the home and workspace controls. The reveal was inspected at 390 and 1280 pixels. Reduced motion bypassed the reveal.

The browser test intercepted the GPT endpoint and verified a redacted single line, consent, an unchanged draft and local order creation. Server tests used simulated provider and shared counter responses. An isolated local ledger allowed reservations 4,999 and 5,000 and refused 5,001. No paid model request, live Redis check or hosted deployment was performed. These checks do not establish model accuracy, account enforcement or actual billing.

## Mobile follow-up

The latest local production build passed 178 unit tests, 11 browser scenarios, lint, type checks and the local API checks. These include the 56 layout combinations. A separate 375-pixel check of nine pages in English and Amharic found no horizontal page overflow across the 18 combinations.

The new Chromium touch test reproduces a switch tap 100 ms after a language change, reloads the selected palette and repeats the toggle inside the workspace. It checks the product editor at 320, 360, 375, 390, 430 and 768 pixels, then taps the quantity controls and opens the 1,600 ETB invoice. Test coverage uses simulated mobile screens. Physical devices, Safari and on-screen keyboards remain unverified.

## Palette and interaction verification

The updated local code passed 178 unit tests and 12 Chromium scenarios. After the final colour adjustments, the build and the palette, mobile, audit and 56-layout checks passed again. The palette test reads screenshot pixels at 375 and 1,280 pixels, including Chromium auto-darkening with the system preference set to dark at 375 pixels. It checks the dark background and button as well as ivory, teal, peach and white in light mode. A separate forced override with a light system preference still recoloured the page. A device-wide override may take precedence over the site.

The additional scenario covers playback, paper-plane animation cleanup and reduced motion. A fresh chat about seven blue pens corrected to five at 35 ETB produced a 175 ETB invoice with zero verified and 175 ETB outstanding. This was a local parsing check. A live GPT connection attempt timed out. The session logo behaviour was tested against a simulated, source-checked reply only.

## Live GPT check on December 25, 2026

The local server helper received a model availability error for GPT-5 nano. The first GPT-6 Luna response passed schema and quote validation but failed the payment classification check. After the instructions distinguished payment claims from prices, the helper classified the fictional line "I paid 175 birr." as payment and quoted "I paid". The local calculation kept all 175 ETB outstanding. This single example checks connectivity and response handling. It does not measure overall accuracy or test the deployed site.

## Full conversation analysis and judge access

The deployed app now reads the whole conversation with consent. Two fictional orders tested whether GPT would use corrections from earlier messages when drafting a reply.

| Chat | Result |
| --- | --- |
| Handbags | Replacing one black bag with beige left three bags. The final location was Megenagna around 3 PM. The app calculated 4,650 ETB including delivery and an estimated 2,650 ETB balance after the reported transfer. The first run missed the absent phone number. After a delivery check was added, the next run asked which number the courier should call. |
| Hoodies | Changing one of three black hoodies to white left two black and one white. Pickup removed the need for a delivery fee. The reply asked when the buyer would collect the order. |

The merchant still verifies funds independently. These two examples check specific behavior and cannot establish general accuracy.

All 184 automated tests passed. Browser checks covered judge sign-in, the shared workspace, consent, editing a chat, retries and sign-out. A counter test simulated an exhausted browser, verified that it received 10 fresh attempts and checked that subsequent attempts still counted toward the shared pool.
