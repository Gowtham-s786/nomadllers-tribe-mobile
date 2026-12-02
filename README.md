# Nomadller's Tribe — iOS & Android app

Expo SDK 58 / React Native 0.88 / TypeScript application for Nomadller's Tribe.

## Implemented
- Expo Router navigation for Explore, My Trips, Account, trip details and booking checkout.
- Published trip catalogue and departure availability from Supabase.
- Email registration, sign-in and sign-out.
- Customer booking history.
- Departure-specific traveller and pickup-point form.
- Razorpay native checkout flow: server order creation, native checkout, server verification.
- Supabase Edge Function source for order creation, verification and Razorpay webhooks.
- Secure native session storage using iOS Keychain / Android Keystore.
- EAS profiles for internal Android APK, iOS internal distribution and store release.

## Important release state
The code is committed, but it is **not yet a tested or released binary**. Supabase Edge Functions are source-only and have not been deployed because Razorpay secrets are not configured. The database currently has no departure records, so there is no real trip checkout to exercise. Do not accept live payments until the checklist below is complete.

## Requirements
- Node.js 22.13+ (or supported Node 24.3+)
- npm
- Expo account and EAS CLI
- Apple Developer account for TestFlight/App Store builds
- Google Play Console account for Play Store release
- Confirmed Supabase project keys
- Razorpay merchant account and test credentials

## Configure local environment
\`\`\`bash
npm install
cp .env.example .env
\`\`\`
Set \`EXPO_PUBLIC_SUPABASE_URL\` and \`EXPO_PUBLIC_SUPABASE_ANON_KEY\` in \`.env\`. These are client-side publishable credentials. Never place Supabase service-role or Razorpay key secret in the app.

Then align SDK package versions and validate:
\`\`\`bash
npx expo install --fix
npx expo-doctor
npm run typecheck
\`\`\`

## Run and build
\`\`\`bash
npx expo start
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
eas build --platform ios --profile preview
\`\`\`

For store builds:
\`\`\`bash
eas build --platform all --profile production
\`\`\`
Submit only after testing:
\`\`\`bash
eas submit --platform android --profile production
eas submit --platform ios --profile production
\`\`\`

Razorpay is a native module. EAS must generate native projects during prebuild; Expo Go is not sufficient for testing payments. See the official [Razorpay React Native SDK](https://github.com/razorpay/react-native-razorpay).

## Backend launch checklist
1. Set the Supabase project URL and publishable/anon key in local .env and EAS environment variables.
2. Add Supabase Function secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.
3. Deploy create-razorpay-order and verify-razorpay-payment with JWT verification enabled.
4. Deploy razorpay-webhook with JWT verification disabled; the function verifies Razorpay's HMAC signature itself.
5. Configure the Razorpay webhook URL to the deployed razorpay-webhook function and subscribe to payment.captured.
6. Reconcile the website's full trip catalogue with Supabase and create real future departures and pickup points.
7. Test holds, seat concurrency, expired holds, coupons, duplicate webhook events, payment capture, failure, cancellation and refunds using Razorpay test mode.
8. Review Supabase security/performance advisors and Apple/Google store requirements before launch.

See supabase/README.md, supabase/security-review.md, and supabase/razorpay-integration-plan.md.
