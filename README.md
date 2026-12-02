# Nomadller's Tribe — iOS & Android

Expo / React Native / TypeScript mobile app starter.

## Current scope
- Native navigation for Explore, My Trips and Account.
- Published trip catalogue loaded from Supabase.
- Trip detail view.
- EAS build profiles for iOS and Android.
- Safe environment-variable template.
- Razorpay server integration plan (not yet activated).

## Run locally
```bash
npm install
cp .env.example .env
# Fill the Supabase project URL and publishable/anon key
npx expo start
```

## EAS builds
```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
eas build --platform ios --profile preview
```

Production store builds use `eas build --platform all --profile production`.

## Security
Never put Supabase service_role or Razorpay key secret in the app. The app must call server-side Supabase Edge Functions for booking holds, price calculation, Razorpay order creation and signature/webhook verification.

## Not yet production complete
Authentication UI, departures, seat holds, traveller details, native Razorpay checkout, server-side payment verification/webhooks, cancellations/refunds, notifications and store submissions remain to be implemented and tested.
