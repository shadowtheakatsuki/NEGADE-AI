# Storage and privacy

Pasted messages are processed in the browser. The app stores personal orders, inventory and settings in browser storage on the current device. Sample orders are temporary. Nothing connects directly to a messaging or banking account.

Anyone who can access this browser profile may see the orders. Avoid storing unnecessary personal information. Use a dedicated profile on shared devices. Export a copy before clearing site data or moving devices. Exports can contain customer details, so keep them private.

A message saying money was sent is an unverified claim. Verify your account independently before recording a receipt.

## Optional GPT suggestions

Opening AI Mode checks availability without sending a message. After you check the consent box and select **Analyze with AI**, the whole conversation in the text box goes through the NEGADÉ AI server to OpenAI. Remove sensitive details and only submit chats you have permission to share. Each attempt requires new consent. A failure leaves the chat available for manual retry. The analysis and reply are separate from saved orders.

The server sends only a fixed task description, a language preference, a schema and the approved chat to the model. Judges sign in with a shared judge key. A two-hour access cookie is separate from a 30-day random browser identifier used for usage limits. Private storage holds a count per browser and a shared count. Anyone with the key may use the shared allowance before expiry. The request uses `store: false`. Provider retention rules can still apply. Read [OpenAI's data controls](https://developers.openai.com/api/docs/guides/your-data) before enabling the feature.
