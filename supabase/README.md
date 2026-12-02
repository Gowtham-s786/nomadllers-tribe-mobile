# Backend inspection

Confirmed project ref: llsheawoooxjrprlydex (user confirmed this is the intended backend).

Inspected public schema tables: profiles, admin_users, trips, departures, pickup_points, coupons, bookings, booking_travellers, payments, coupon_usages, enquiries, notifications. RLS was enabled on each inspected public table.

Trip query showed six published experiences and four unpublished draft experiences. The published trip names/prices matched the known Nomadller's Tribe catalogue. No departure or booking rows were present at inspection time.

No migrations or database mutations were performed during inspection. Before enabling checkout, inspect the actual RLS policies and any existing Edge Functions. The Supabase project should remain the source of truth for departure inventory and prices.
