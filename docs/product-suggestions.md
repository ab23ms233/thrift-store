# Product title and category suggestions

The create-product form can send up to five resized photos to the authenticated `suggest-product` Supabase Edge Function. The function reads the same `categories` rows used by the dropdown, requests a structured suggestion from Gemini, validates the returned title and category, and never creates or changes a listing. Photos are sent inline for inference and are not stored by this feature.

The function accepts JPEG, PNG, and WebP images up to 250 KB each. The browser resizes images to a maximum dimension of 1024 pixels before sending them. Each authenticated account can request five suggestions per 15-minute window. The rate-limit migration stores only the account ID and short-lived counter timestamps; stale counters are pruned when new requests arrive.

## Secrets and model

Configure these secrets on a development Supabase project first:

- `GEMINI_API_KEY`: an API key created for the Gemini API. Keep it in Edge Function secrets; never add it to React environment variables, source control, or the Android app.
- `GEMINI_MODEL`: a model name enabled for that key. `gemini-3.8-flash` is the current stable default documented for this implementation; the setting remains configurable.

The function also uses the Supabase Edge Function environment values `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. The service role key is used only server-side for the rate-limit RPC. Do not copy it into frontend configuration.

Gemini 3.8 Flash has a free tier with quotas. Google's published paid standard rates are currently $0.75 per million input tokens and $3.75 per million output tokens through December 31, 2026, scheduled to change to $1.50 and $7.50 respectively on January 1, 2027. Image input is token-billed too, so actual cost depends on the photos sent. Check Google's current [model list](https://ai.google.dev/gemini-api/docs/models) and [pricing](https://ai.google.dev/gemini-api/docs/pricing) before enabling inference for users. This feature adds no package dependency.

Google's current pricing page says free-tier submissions may be used to improve its products, while paid-tier submissions are not. Review the provider's latest data terms and choose the account tier accordingly before sending real user photos.

## Development setup

Use a development Supabase project and its project reference for all commands below. Do not point these commands at production without a separate reviewed release approval.

1. Link the Supabase CLI to the development project and apply the reviewed rate-limit migration there:

   ```sh
   supabase link --project-ref <development-project-ref>
   supabase db push
   ```

2. Set the Gemini key and model as Edge Function secrets:

   ```sh
   supabase secrets set GEMINI_API_KEY=<your-key> GEMINI_MODEL=gemini-3.8-flash
   ```

3. Run locally with a local Supabase stack and an untracked env file containing the local Supabase values plus `GEMINI_API_KEY` and `GEMINI_MODEL`:

   ```sh
   supabase start
   supabase functions serve suggest-product --env-file supabase/.env.local
   npm start
   ```

4. After review, deploy the function only to the development project:

   ```sh
   supabase functions deploy suggest-product
   ```

The Edge Function validates the Supabase access token with Auth even when the platform gateway also verifies JWTs. It queries categories with the caller's token and uses the service role only to call the restricted rate-limit RPC.

## Manual checks

- On the create-product page, select one photo and then several photos. Confirm one suggestion fills the title and category for each selection, and that typing into either field before the response arrives preserves that field.
- Replace or remove a photo while a request is running. Confirm an older response does not change the newer form state.
- Use the retry control after disabling the Gemini secret or interrupting provider access. Confirm title/category can still be entered and a product can still be published manually.
- Call the function without a session, with invalid MIME/base64 data, with more than five images, and with an invalid/unclear model output. Confirm structured errors and no product mutation.
- Request more than five suggestions within 15 minutes for one account and confirm the sixth request receives HTTP 429.

The feature does not retain uploaded inference images. Gemini receives the resized image bytes for processing; review the provider's current data handling terms for the API account before enabling this feature.
