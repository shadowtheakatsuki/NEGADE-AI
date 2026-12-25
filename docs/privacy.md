# Storage and privacy

Pasted messages are processed in the browser. The app stores personal orders, inventory and settings in browser storage on the current device. Sample orders are temporary. Nothing connects directly to a messaging or banking account.

Anyone who can access this browser profile may see the orders. Avoid storing unnecessary personal information. Use a dedicated profile on shared devices. Export a copy before clearing site data or moving devices. Exports can contain customer details, so keep them private.

A message saying money was sent is an unverified claim. Verify your account independently before recording a receipt.

## Optional GPT suggestions

Opening the reply helper checks availability without a message. If the owner selects a single line, edits the preview, enters the owner code, checks consent and presses **Send preview once**, that preview goes through the NEGADÉ server to OpenAI. Remove identifying or sensitive details first. Editing the preview has no effect on the original order. Consent resets after each attempt. The app does not save the owner code or the reply to its order database.

The server sends only a fixed task description, a schema and that preview to the model. The counter stores a number. The request uses `store: false`. Provider retention rules can still apply. Read [OpenAI's data controls](https://developers.openai.com/api/docs/guides/your-data) before enabling the feature.
