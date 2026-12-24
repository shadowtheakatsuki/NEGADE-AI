# Order tests

Open **Order tests** and select **Run all 30**. The browser parses each example from its raw chat, rebuilds the order and compares the result against the expected products, quantities, unit prices, totals, delivery, discount, payment claim, cancellation and review status. You can inspect a case or export the results as JSON.

The examples are hand-written checks for supported patterns. The match rate describes these examples only. The separate automated tests in tests/orders.test.ts also check each stage of all eight demos, corrections, duplicate messages and ambiguous prices.
