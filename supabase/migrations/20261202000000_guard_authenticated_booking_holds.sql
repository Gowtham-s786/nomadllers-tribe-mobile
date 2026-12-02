-- Applied to Supabase project llsheawoooxjrprlydex on 2026-12-02.
-- Restrict this overload to a server-supplied authenticated customer ID and reject past departures.
CREATE OR REPLACE FUNCTION public.create_booking_hold(
  p_departure_id uuid,
  p_travellers integer,
  p_pickup_point text,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_coupon_code text DEFAULT NULL::text,
  p_customer_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_departure public.departures;
  v_coupon public.coupons;
  v_pickup_id uuid;
  v_customer_id uuid := p_customer_id;
  v_subtotal integer;
  v_discount integer := 0;
  v_available integer;
  v_used integer;
  v_customer_used integer;
  v_booking public.bookings;
begin
  if p_customer_id is null then raise exception 'authenticated customer is required'; end if;
  if p_travellers < 1 or p_travellers > 12 then raise exception 'traveller count must be between 1 and 12'; end if;
  if char_length(trim(p_customer_name)) < 2 or char_length(trim(p_customer_name)) > 80 then raise exception 'invalid customer name'; end if;
  if char_length(trim(p_customer_email)) > 254 or position('@' in p_customer_email) < 2 then raise exception 'invalid customer email'; end if;
  if char_length(trim(p_customer_phone)) < 10 or char_length(trim(p_customer_phone)) > 16 then raise exception 'invalid customer phone'; end if;

  select d.* into v_departure from public.departures d
    join public.trips t on t.id = d.trip_id
    where d.id = p_departure_id and d.is_active and t.published
      and d.starts_on >= (now() at time zone 'Asia/Kolkata')::date
    for update of d;
  if not found then raise exception 'departure unavailable or date has passed'; end if;

  update public.bookings set status = 'cancelled', updated_at = now()
    where departure_id = p_departure_id and status = 'pending' and hold_expires_at <= now();
  select pp.id into v_pickup_id from public.pickup_points pp
    where pp.departure_id = p_departure_id and pp.name = trim(p_pickup_point);
  if v_pickup_id is null then raise exception 'pickup point unavailable'; end if;

  select v_departure.seats_total - v_departure.seats_booked - coalesce(sum(b.traveller_count), 0)::integer
    into v_available from public.bookings b
    where b.departure_id = p_departure_id and b.status = 'pending' and b.hold_expires_at > now();
  if v_available < p_travellers then raise exception 'not enough seats'; end if;
  v_subtotal := v_departure.price_inr * p_travellers;

  if nullif(trim(p_coupon_code), '') is not null then
    select c.* into v_coupon from public.coupons c
      where upper(c.code) = upper(trim(p_coupon_code)) and c.is_active
        and (c.starts_at is null or c.starts_at <= now())
        and (c.expires_at is null or c.expires_at > now())
        and (c.trip_id is null or c.trip_id = v_departure.trip_id)
      for update;
    if not found then raise exception 'coupon invalid or expired'; end if;
    if v_subtotal < v_coupon.minimum_booking_inr then raise exception 'coupon minimum not met'; end if;
    select count(*)::integer into v_used from public.coupon_usages u where u.coupon_id = v_coupon.id;
    select v_used + count(*)::integer into v_used from public.bookings b
      where b.coupon_id = v_coupon.id and b.status = 'pending' and b.hold_expires_at > now();
    if v_coupon.usage_limit is not null and v_used >= v_coupon.usage_limit then raise exception 'coupon usage limit reached'; end if;
    select count(*)::integer into v_customer_used from public.coupon_usages u
      where u.coupon_id = v_coupon.id and lower(u.customer_email) = lower(trim(p_customer_email));
    select v_customer_used + count(*)::integer into v_customer_used from public.bookings b
      where b.coupon_id = v_coupon.id and lower(b.customer_email) = lower(trim(p_customer_email))
        and b.status = 'pending' and b.hold_expires_at > now();
    if v_customer_used >= v_coupon.per_customer_limit then raise exception 'coupon customer limit reached'; end if;
    v_discount := case when v_coupon.discount_type = 'percentage'
      then round(v_subtotal * v_coupon.discount_value / 100.0)::integer else v_coupon.discount_value end;
    if v_coupon.maximum_discount_inr is not null then v_discount := least(v_discount, v_coupon.maximum_discount_inr); end if;
    v_discount := least(v_discount, v_subtotal);
  end if;

  insert into public.bookings (
    departure_id, customer_id, customer_name, customer_email, customer_phone,
    pickup_point_id, traveller_count, coupon_id, subtotal_inr, discount_inr,
    total_inr, status, hold_expires_at
  ) values (
    p_departure_id, v_customer_id, trim(p_customer_name), lower(trim(p_customer_email)), trim(p_customer_phone),
    v_pickup_id, p_travellers, v_coupon.id, v_subtotal, v_discount,
    v_subtotal - v_discount, 'pending', now() + interval '10 minutes'
  ) returning * into v_booking;

  return jsonb_build_object(
    'id', v_booking.id, 'reference', v_booking.reference, 'status', v_booking.status,
    'subtotal', v_booking.subtotal_inr, 'discount', v_booking.discount_inr,
    'total', v_booking.total_inr, 'holdExpiresAt', v_booking.hold_expires_at
  );
end;
$function$;
