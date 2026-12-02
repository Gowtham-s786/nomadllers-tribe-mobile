import { adminClient, authenticatedUser, hmacSha256Hex, json, razorpayAuth, safeEqual, corsHeaders } from "../_shared/common.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const user = await authenticatedUser(req);
    if (!user) return json({ error: "Sign in before verifying payment." }, 401);

    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) return json({ error: "Razorpay is not configured." }, 503);

    const { bookingId, orderId, paymentId, signature } = await req.json();
    if (![bookingId, orderId, paymentId, signature].every(x => typeof x === "string" && x.length > 0)) {
      return json({ error: "Missing payment verification fields." }, 400);
    }

    const expected = await hmacSha256Hex(keySecret, orderId + "|" + paymentId);
    if (!safeEqual(expected, signature)) return json({ error: "Payment signature is invalid." }, 400);

    const admin = adminClient();
    const { data: booking, error: bookingError } = await admin.from("bookings")
      .select("id,customer_id,total_inr,status,hold_expires_at,reference")
      .eq("id", bookingId).eq("customer_id", user.id).maybeSingle();
    if (bookingError || !booking) return json({ error: "Booking not found for this account." }, 404);

    const { data: payment, error: paymentError } = await admin.from("payments")
      .select("id,amount_inr,provider_order_id,status")
      .eq("booking_id", bookingId).eq("provider", "razorpay").eq("provider_order_id", orderId).maybeSingle();
    if (paymentError || !payment) return json({ error: "Payment order does not belong to this booking." }, 404);
    if (Number(payment.amount_inr) !== Number(booking.total_inr)) return json({ error: "Stored payment amount mismatch." }, 409);

    const paymentResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
      headers: { Authorization: razorpayAuth(keyId, keySecret) },
    });
    let remote = await paymentResponse.json();
    if (!paymentResponse.ok || remote.order_id !== orderId || remote.currency !== "INR" ||
        Number(remote.amount) !== Number(payment.amount_inr) * 100) {
      return json({ error: "Razorpay payment details do not match the booking." }, 409);
    }

    if (remote.status === "authorized") {
      const captureResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId) + "/capture", {
        method: "POST",
        headers: { Authorization: razorpayAuth(keyId, keySecret), "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(payment.amount_inr) * 100, currency: "INR" }),
      });
      remote = await captureResponse.json();
      if (!captureResponse.ok) return json({ error: "Payment is authorised but capture failed. Support reconciliation is required." }, 502);
    }
    if (remote.status !== "captured") return json({ error: "Payment has not been captured.", paymentStatus: remote.status }, 409);

    const { data: confirmation, error: confirmError } = await admin.rpc("confirm_booking_payment", {
      p_booking_id: bookingId,
      p_provider: "razorpay",
      p_provider_order_id: orderId,
      p_provider_payment_id: paymentId,
      p_webhook_event_id: null,
      p_amount_inr: Number(payment.amount_inr),
    });
    if (confirmError) return json({ error: "Payment captured but booking confirmation needs reconciliation.", reference: booking.reference }, 502);
    return json({ success: true, ...confirmation });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});
