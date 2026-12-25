# Owner and judge GPT suggestions

NEGADÉ AI works without GPT. In AI Mode, review the full conversation, remove private details and consent to sharing it before choosing **Analyze with AI**. GPT extracts final items, changes, delivery and payment claims and drafts an editable reply in English or Amharic. The app estimates totals in santim. Review the result before copying. The model cannot send customer messages, change orders or verify funds.

## Protect the project

1. Revoke exposed keys in [API keys](https://platform.openai.com/api-keys). Use a new project key only on the server. Keep it out of chat, Git, screenshots and browser settings.
2. Check the project's [spending settings](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform). For a $15 ceiling, leave a margin by setting the project limit lower and enabling enforcement where available. Alerts alone do not stop traffic. Review usage for other clients on the same account.
3. Generate an independent owner code in a password manager using at least 24 random letters and digits. Treat it as a secret. The owner enters this code in the helper. Never enter a provider key in the site.

## Local setup

Copy .env.example to .env.local if the file does not exist. Set OPENAI_API_KEY and NEGADE_OWNER_CODE. Set NEGADE_LOCAL_LEDGER=1 on a single local server with persistent storage. Leave the Blob and Redis settings empty. Restart the server. The local .negade-usage file grows by one byte per reservation. Keep it between restarts.

## Vercel setup

In the NEGADÉ AI project's production environment, set OPENAI_API_KEY and NEGADE_OWNER_CODE as server secrets. Connect a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. The size of negade/clarify-lifetime.bin records the reservation count. [Conditional writes](https://vercel.com/docs/vercel-blob/using-blob-sdk) prevent concurrent requests from reserving the same slot. A write conflict stops the request before it reaches OpenAI. As an alternative, add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for one shared, persistent [Upstash Redis counter](https://upstash.com/docs/redis/features/restapi). Keep NEGADE_LOCAL_LEDGER unset. Never use NEXT_PUBLIC_ for these variables. Deploy the updated revision after configuration.

GET /api/clarify returns availability based only on configuration. It does not check billing or call either service. Test with a fictional order and a short fictional chat. Without configuration, a valid owner code, explicit consent and a successful reservation, no model request is made. Remove OPENAI_API_KEY and restart or redeploy to disable it.

## Retrying a suggestion

If the helper fails to open, choose **Check again**. This only checks availability. A temporary failure keeps the chat and code in the open form. Check the consent box again and select **Retry once** to make one new request. An incorrect code is cleared. After a successful reply, **Ask again** reopens the form. No retry happens automatically.

## Judge Mode

On [Log in](https://negade-ai.vercel.app/login), select **Organizer · Shared judge key**. Enter the owner code to copy the shared key or link. Give all judges the same key. Keep the owner code private. Opening the judge link fills in the key and removes the fragment from browser history. Select **Enter Judge Mode**. Sign out on shared devices.

Set NEGADE_JUDGE_ACCESS as a sensitive production variable containing JSON with until (exclusive UTC epoch milliseconds) and key (four groups of four random uppercase letters or digits 2 to 9 separated by hyphens). Server checks enforce expiration on sign-in and every request. The judge session cookie lasts two hours. A separate random browser ID cookie tracks usage for 30 days and grants no access by itself.

The server enforces 10 attempts per browser and 100 total for everyone sharing the key. Separate browser profiles count separately. Clearing cookies cannot reset the shared pool. At $0.006 reserved per attempt the event allocates $0.60 of the $1 model budget at the configured rates. Failed reservations stop inference. Each paid attempt also counts toward the overall limit. Only the conversation in the text box is shared after consent.

## Cost controls

The server fixes the model to [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), sets reasoning effort to `none`, allows up to 8,000 characters, limits generated tokens to 1,920, disables tools and makes no automatic retries. At standard rates of $0.10 per million input tokens and $0.50 per million output tokens, 2,000 input tokens plus 1,920 output tokens cost about $0.00116. The server checks the configured rates against a $0.50 per-request ceiling with a margin for higher long-context and cache-write rates. Update the rate constants if pricing changes. Actual usage varies. Local parsing incurs no model charge.

The server reserves before contacting the provider. The counter stops model calls after 5,000 reservations, including provider errors. At the example size, 5,000 calls cost about $5.80. The counter has no automatic reset. Storage failures stop suggestions. [Vercel Blob plan limits](https://vercel.com/docs/vercel-blob/usage-and-pricing) may be reached sooner. Deleting, replacing or evicting the counter, moving to another database, starting a separate local ledger or losing the local folder resets or separates the count. Hosting, storage, changes in pricing and other uses of the account are outside this estimate. The count cannot guarantee an account-wide dollar limit.

## Check the connection

From the repository root with Node 22.18 or later and OPENAI_API_KEY set in the environment, run `node scripts/check-gpt.mjs`. The script first checks a fictional mixed-language order and then sends that fictional conversation. It uses the application server helper with a temporary in-process owner code. The provider step can incur one API charge. Pass `--local-only` to skip networking.

A successful command tests the helper and key. It does not configure a deployment. NEGADÉ AI is the product name. Open the reply helper to check live availability. The three interactive examples on the homepage are prepared and make no provider requests.
