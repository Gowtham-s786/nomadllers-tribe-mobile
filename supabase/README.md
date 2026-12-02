# Existing Supabase backend: inspection and setup notes

Confirmed project ref: `llsheawoooxjrprlydex` (owner confirmed this is the intended backend).

## Inspected schema
Tables: profiles, admin_users, trips, departures, pickup_points, coupons, bookings, booking_travellers, payments, coupon_usages, enquiries and notifications. RLS is enabled on every inspected public table.

The direct trip query returned 10 trip records: six published and four drafts. The public website homepage presents a much larger catalogue, so the website content and database are not yet fully reconciled.

At inspection time, departures and bookings were empty. Populate real future departures and pickup points before enabling checkout.

## Existing server functions
- `create_booking_hold` — service-role-only overloads; creates a 10-minute hold, validates capacity, pickup point and coupon limits.
- `confirm_booking_payment` — service-role-only; confirms the booking and increments booked seats after the server verifies the payment.
- `get_departure_availability` — public read-only aggregate availability RPC.
- `validate_booking_coupon` — public coupon prevalidation RPC.

The 8-argument booking-hold overload was patched on 2 Dec 2026 to require a non-null customer ID and reject past departure dates in Asia/Kolkata. See `migrations/20261202000000_guard_authenticated_booking_holds.sql`.

## Edge Functions
Source is committed in:
- `functions/create-razorpay-order/index.ts`
- `functions/verify-razorpay-payment/index.ts`
- `functions/razorpay-webhook/index.ts`
- `functions/_shared/common.ts`

They are not deployed yet. Before deployment, add these secrets in Supabase Edge Function secrets:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Supabase runtime environment must provide `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Never place the service-role key or Razorpay secret in the app or GitHub.

Deploy `create-razorpay-order` and `verify-razorpay-payment` with JWT verification enabled. Deploy `razorpay-webhook` with JWT verification disabled because it validates the Razorpay HMAC signature itself. Configure the Razorpay dashboard webhook for `payment.captured`.

## Safety
No production payments or seed departure records have been created. No customer or booking data was modified. The one DDL change above only added server-side booking input/date guards.
