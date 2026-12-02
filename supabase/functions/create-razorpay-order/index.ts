import { adminClient, authenticatedUser, json, razorpayAuth, corsHeaders } from "../_shared/common.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let bookingId: string | null = null;
  try {
    const user = await authenticatedUser(req);
    if (!user) return json({ error: "Sign in before booking." }, 401);

    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) return json({ error: "Razorpay is not configured on the server." }, 503);

    const body = await req.json();
    const departureId = String(body.departureId ?? "");
    const travellers = Number(body.travellers);
    const pickupPoint = String(body.pickupPoint ?? "");
    const customerName = String(body.customerName ?? "").trim();
    const customerEmail = String(body.customerEmail ?? user.email ?? "").trim();
    const customerPhone = String(body.customerPhone ?? "").trim();
    const couponCode = body.couponCode ? String(body.couponCode).trim() : null;

    if (!departureId || !pickupPoint || !customerName || !customerEmail || !customerPhone ||
        !Number.isInteger(travellers) || travellers < 1 || travellers > 12) {
      return json({ error: "Please provide valid departure, traveller, contact and pickup details." }, 400);
    }

    const admin = adminClient();
    const { data: hold, error: holdError } = await admin.rpc("create_booking_hold", {
      p_departure_id: departureId,
      p_travellers: travellers,
      p_pickup_point: pickupPoint,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_customer_phone: customerPhone,
      p_coupon_code: couponCode,
      p_customer_id: user.id,
    });
    if (holdError) return json({ error: holdError.message }, 409);
    bookingId = hold.id;

    const amountPaise = Number(hold.total) * 100;
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
      await admin.from("bookings").update({ status: "failed" }).eq("id", bookingId).eq("status", "pending");
      return json({ error: "Invalid server-calculated booking amount." }, 422);
    }

    const orderResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: razorpayAuth(keyId, keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: String(hold.reference).slice(0, 40),
        notes: { booking_id: bookingId, booking_reference: hold.reference, customer_id: user.id },
      }),
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok || !order.id) {
      await admin.from("bookings").update({ status: "failed" }).eq("id", bookingId).eq("status", "pending");
      return json({ error: "Razorpay could not create the payment order.", details: order.error?.description ?? null }, 502);
    }

    const { error: paymentError } = await admin.from("payments").insert({
      booking_id: bookingId,
      provider: "razorpay",
      provider_order_id: order.id,
      amount_inr: Number(hold.total),
      status: "created",
    });
    if (paymentError) {
      await admin.from("bookings").update({ status: "failed" }).eq("id", bookingId).eq("status", "pending");
      return json({ error: "Could not record the payment order. Please contact support before retrying." }, 500);
    }

    return json({
      bookingId,
      bookingReference: hold.reference,
      keyId,
      orderId: order.id,
      amount: amountPaise,
      currency: "INR",
      customer: { name: customerName, email: customerEmail, contact: customerPhone },
      holdExpiresAt: hold.holdExpiresAt,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});
