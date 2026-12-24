# Evaluation

The fixed dataset in [lib/dataset.ts](../lib/dataset.ts) contains six groups of five cases. Each case has a transcript, authored event arrays and an explicit expected order. Monetary values in the dataset and JSON are santim.

## Local calculation path

Select **Calculation tests** and **Run all 30**. This feeds authored events into the actual reducer. The test suite and browser lab matched all 30 expected orders in this build. This checks the event contract and arithmetic. No language model or text parser runs in this path. It says nothing about Gemini accuracy.

## Live path

**Not yet evaluated.** The intended default is gemini-3.5-flash with prompt negade-events-1.0. Configure the server, select **Live Gemini**, choose one to three cases and confirm sending the public examples. Batches stop on errors. The latest live results in this browser are accessible under **Recorded Gemini**. Download JSON for the returned model identifier, version, timestamp, source-linked events, expectations, elapsed time and any errors. Results are replaced for rerun cases.

## Scoring

- Exact match requires identical ordered [name, quantity, unit price] tuples, total, fee, discount, claim amount, method, cancellation and explicit clarification flags. Matching is literal, including capitalization and line order. Synonyms can score poorly.
- Product, quantity and price scores compare the corresponding ordered arrays per conversation. An empty reference list matches an empty extraction.
- Cancellation measures whole-order cancellation. Partial cancellations are tested through line contents. Clarification measures explicit questions and review events, excluding automatic missing-field alerts. Both detection scores count true negatives.
- Calculation compares the produced total with a separate arithmetic check on the actual lines. An extracted order can be wrong even when this check passes.
- Timing uses performance.now around each run, including HTTP time for live calls. Accuracy excludes failed calls. Latency includes failed calls. Check completed count and errors alongside percentages.

The examples were authored during development from the brief. They are synthetic, small and overlap the prompt scenarios. There is no held-out merchant benchmark or screenshot accuracy score.
