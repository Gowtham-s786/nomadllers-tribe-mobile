# Supabase security and readiness review — 2 Dec 2026

Project confirmed by owner: `llsheawoooxjrprlydex`.

## Observed architecture

- 13 public tables, all with row-level security enabled.
- Public read policies exist for published trips, active departures for published trips, and pickup points belonging to active public departures.
- Authenticated customers can read their own bookings, traveller rows, profile, notifications and payments.
- Admin policies use `is_admin()` for privileged management.
- Public enquiry submission is explicitly allowed with field-length checks.
- Direct booking and payment table writes are not granted to anon/authenticated roles.
- No Supabase Edge Functions were deployed at inspection time. Source for order creation, payment verification and webhook verification has since been committed under `supabase/functions/`, but has not been deployed because Razorpay server secrets are not configured.

## Existing server-side database functions

- `create_booking_hold(...)` has two overloads. Both are executable by service_role only. The 8-argument overload accepts `p_customer_id` and must only be called by a server function after verifying the caller's JWT. On 2 Dec 2026, migration `guard_authenticated_booking_holds` was applied: it now rejects a null customer ID and past departures using Asia/Kolkata date handling. Its grants were rechecked: only `service_role` can execute it.
- `confirm_booking_payment(...)` is executable by service_role only. It checks the booking total, order/payment identifiers, pending status and hold expiry, then confirms the booking and increments booked seats. Call it only after server-side Razorpay signature and payment-state verification.
- `get_departure_availability(text)` is callable by anon/authenticated and returns aggregate seat availability only. It is SECURITY DEFINER; this is intentional public read behaviour but triggers Supabase linter warnings.
- `validate_booking_coupon(uuid, integer, text)` is callable by anon/authenticated and returns coupon validity/discount totals, not customer data. It is SECURITY DEFINER and triggers the same linter warning. Final coupon limits are enforced by the booking-hold function.

## Important data mismatch

The website currently presents a much larger catalogue (30+ experiences in the public homepage crawl). The confirmed Supabase project contains 10 trip rows in the direct query, of which 6 are published and 4 are drafts. The website and this database are therefore not yet proven to share the complete catalogue.

The departures table was empty at inspection time. This means no app checkout can be truthfully enabled yet, regardless of payment integration status.

## Supabase advisor findings

Security advisor reports two warning groups (four role/function findings): the two intentionally public SECURITY DEFINER read/validation functions above. No changes were made in response. Review whether these public RPCs are intended; if yes, document the intended grants and keep their SQL fully schema-qualified with a fixed search_path.

## Required before real-money checkout

1. Reconcile website catalogue vs database trip rows; confirm canonical source and import the missing content only after validation.
2. Populate real future departures, capacities, and pickup points.
3. Deploy authenticated Edge Functions for Razorpay order creation and payment verification; deploy a separately signature-verified webhook endpoint.
4. Set Razorpay test credentials as Supabase Function secrets (never in app config or GitHub).
5. Run RLS, concurrency, duplicate webhook, expired hold, coupon-limit and payment-failure tests.
6. Implement and test cancellation/refund reconciliation for captured payments whose seat holds expire.
7. Run Supabase security and performance advisors again before production.

One non-destructive DDL migration was applied to add the booking-hold date/customer guard. No seed departure data, customer data, bookings or payments were created or modified.
