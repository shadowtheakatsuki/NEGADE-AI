# Owner-only GPT suggestions

NEGADÉ works without GPT. The assistant classifies one selected message, quotes the phrase behind its choice and suggests an editable question from a local English or Amharic list. A quoted substring confirms where the words came from. The model may still misunderstand them. No suggestion can edit the order or send a customer message.

## Protect the project

1. Revoke exposed keys in [API keys](https://platform.openai.com/api-keys). Use a new project key only on the server. Keep it out of chat, Git, screenshots and browser settings.
2. Check the project's [spending settings](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform). For a $15 ceiling, leave a margin by setting the project limit lower and enabling enforcement where available. Alerts alone do not stop traffic. Review usage for other clients on the same account.
3. Generate an independent owner code in a password manager using at least 24 random letters and digits. Treat it as a secret. The owner enters this code in the helper. Never enter a provider key in the site.

## Local setup

Copy .env.example to .env.local if the file does not exist. Set OPENAI_API_KEY and NEGADE_OWNER_CODE. Set NEGADE_LOCAL_LEDGER=1 on a single local server with persistent storage. Leave both Redis settings empty. Restart the server. The local .negade-usage file grows by one byte per reservation. Keep it between restarts.

## Vercel setup

In the NEGADÉ project's production environment, set OPENAI_API_KEY and NEGADE_OWNER_CODE as server secrets. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for one shared, persistent [Upstash Redis counter](https://upstash.com/docs/redis/features/restapi). Keep NEGADE_LOCAL_LEDGER unset. Never use NEXT_PUBLIC_ for these variables. Deploy the updated revision after configuration.

GET /api/clarify returns availability based only on configuration. It does not check billing or call either service. Test with a fictional order and one short redacted line. Without configuration, a valid owner code, explicit consent and a successful reservation, no model request is made. Remove OPENAI_API_KEY and restart or redeploy to disable it.

## Cost controls

The server fixes the model to [GPT-5 nano](https://developers.openai.com/api/docs/models/gpt-5-nano), uses minimal reasoning, allows one 600-byte line, limits generated tokens to 384, disables tools and makes no automatic retries. At $0.05 per million input tokens and $0.40 per million output tokens, an illustrative 2,000 input tokens plus 384 output tokens costs about $0.000254. Actual usage varies. There is no charge from OpenAI for local parsing.

The server reserves before contacting the provider. The counter stops model calls after 5,000 reservations, including provider errors. At the example size, 5,000 calls cost about $1.27. The counter has no automatic reset. Redis failures stop suggestions. Deleting, replacing or evicting the counter, moving to another database, starting a separate local ledger or losing the local folder resets or separates the count. Hosting, Redis, changes in pricing and other uses of the account are outside this estimate. The count cannot guarantee an account-wide dollar limit.

## Check the connection

From the repository root with Node 22.18 or later and OPENAI_API_KEY set in the environment, run `node scripts/check-gpt.mjs`. The script first checks a fictional mixed-language order and then sends only its fictional payment line. It uses the application server helper with a temporary in-process owner code. The provider step can incur one API charge. Pass `--local-only` to skip networking.

A successful command tests the helper and key. It does not configure a deployment. The browser only adds the AI suffix to the logo after a source-checked reply in the current page session. A failed request or reload clears the suffix. Sample replays, local orders, an available configuration and the command-line diagnostic cannot turn the suffix on.
