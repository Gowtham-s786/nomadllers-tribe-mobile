# Razorpay integration plan

1. App requests a seat hold from a Supabase Edge Function.
2. Function validates departure, active pickup, capacity, coupon eligibility and computes the payable amount server-side.
3. Function creates a Razorpay order using server-only credentials.
4. Native app opens Razorpay Checkout using the public Key ID and returned order ID.
5. App submits payment ID, order ID and signature to a verification Edge Function.
6. Function verifies the HMAC signature server-side and confirms payment status before confirming the booking.
7. Razorpay webhook independently verifies its signature and processes events idempotently.
8. Expired unpaid holds release seats; refunds and cancellations reconcile server-side.

Supabase Edge Function secrets only: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.

Do not ship the secret in the app or trust client-calculated totals. Native Razorpay integration requires a compatible Expo development build and native SDK configuration. Payment UI is intentionally not exposed until the server flow is ready.
