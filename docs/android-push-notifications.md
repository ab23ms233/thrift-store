# Android push notifications

This implementation adds Capacitor FCM registration and a Supabase Edge Function for `public.notifications` INSERT webhooks. It does not deploy anything or send push messages by itself.

## Firebase and Android

1. In Firebase Console, enable Cloud Messaging for the Firebase project associated with the Android app.
2. Confirm the Android app package is `in.ac.iiserkolkata.thriftstore`.
3. Keep the downloaded `google-services.json` at `android/app/google-services.json`. Do not commit a service-account private-key JSON file; the Android config file is not the server credential.
4. Run `npm install`, `npm run build`, and `npx cap sync android`. The Capacitor push plugin is included in the Android Gradle project.

## Supabase function configuration

Apply the Stage 1 `device_tokens` migration before testing registration. Deploy the function with JWT verification disabled because the database webhook authenticates with a dedicated header instead of a user JWT:

```text
supabase secrets set FIREBASE_SERVICE_ACCOUNT_JSON='<service-account-json>'
supabase secrets set NOTIFICATION_WEBHOOK_SECRET='<long-random-secret>'
supabase secrets set SUPABASE_SERVICE_ROLE_KEY='<project-service-role-key>'
supabase functions deploy send-push-notification --no-verify-jwt
```

The service-account JSON and service-role key must be supplied directly to the secret manager and must never be placed in React environment variables, source control, or the Android project. The function also uses the platform-provided `SUPABASE_URL`.

In Supabase Dashboard → Database → Webhooks, create a webhook for `public.notifications`, event `INSERT`, targeting the `send-push-notification` Edge Function. Add the header `x-webhook-secret` with the same value as `NOTIFICATION_WEBHOOK_SECRET`. Do not expose that value to the client.

The function re-reads the notification, product, and recipient device tokens using the service role, sends only for `NEW_PRODUCT`, and removes tokens that FCM reports as unregistered. Webhook retries can still result in duplicate pushes because no delivery-history table was added.

## Android testing

Use a real Android 13+ device with Google Play services:

1. Install a debug build with `npx cap open android` or `cd android && gradlew.bat assembleDebug`.
2. Sign in and accept notification permission. Confirm a row appears in `device_tokens` for the signed-in user.
3. Create a product from a different account. Confirm the recipient receives the push and that the seller does not.
4. Test foreground, background, terminated-app tap, permission denial, logout, and account switching.
5. Tapping a push containing `product_id` opens `/products/:productId`; if the product was deleted, the existing product route displays “Product not found.”

If registration fails, check Android permission state and the Capacitor registration error. If delivery fails, check the Edge Function logs without logging tokens, verify the Firebase project ID/service account permissions, and confirm the webhook secret header and `--no-verify-jwt` deployment setting.

