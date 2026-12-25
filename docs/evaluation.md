# Order tests

Open **Order tests** and select **Run all 40**. The browser parses each example from its raw chat, rebuilds the order and compares the result against the expected products, quantities, unit prices, totals, delivery, discount, payment claim, cancellation and review status. You can inspect a case or export the results as JSON.

The examples are hand-written checks for supported patterns. The match rate describes these examples only. The separate automated tests in tests/orders.test.ts also check each stage of all eight demos, corrections, duplicate messages and ambiguous prices.

## What the numbers mean

Eight groups contain five hand-written cases each. Use the group buttons to run just one group. Each case contributes its latest result. A failed run counts as a mismatch. The payment column compares reported and confirmed amounts. The calculation column checks arithmetic separately from the exact order. The language groups describe these examples only.

## Run a small merchant pilot

1. Ask a willing trader for permission. Use the supplied fictional tasks and avoid customer information. Explain that this compares two short tasks, and that stopping is fine.
2. Open **Order tests → Try a timed merchant task**. On the same device, have the participant complete both tasks without coaching. The tool varies the order of the two chats and the assisted condition. The clock runs from opening a chat to submitting the amount.
3. If the participant agrees, download the session JSON before closing the page. It contains task identifiers, response times, answers, correctness and the assisted condition. It contains no customer chats or participant names. Clear the session before the next trial.
4. Ask what felt confusing and which correction they would want to make themselves. Collect voluntary feedback separately. Count actual participants separately from repeat sessions.
5. Report both timing and correctness, including failures and task order. Each participant sees two different tasks. A small convenience sample does not establish typical savings, adoption, or accuracy. The tool cannot verify a participant's occupation.

Automated browser checks also exercise the trial interface. Never count them as participant sessions.
