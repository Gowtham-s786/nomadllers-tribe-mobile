import { adminClient, hmacSha256Hex, json, razorpayAuth, safeEqual, corsHeaders } from "../_shared/common.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!webhookSecret || !keyId || !keySecret) return json({ error: "Webhook is not configured." }, 503);

    const raw = await req.text();
    const supplied = req.headers.get("x-razorpay-signature") ?? "";
    const expected = await hmacSha256Hex(webhookSecret, raw);
    if (!safeEqual(expected, supplied)) return json({ error: "Invalid webhook signature." }, 401);

    const eventId = req.headers.get("x-razorpay-event-id");
    if (!eventId) return json({ error: "Missing Razorpay event ID." }, 400);
    const event = JSON.parse(raw);
    if (event.event !== "payment.captured") return json({ received: true, ignored: event.event });

    const paymentEntity = event.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;
    if (!orderId || !paymentId || paymentEntity.currency !== "INR" || !Number.isInteger(paymentEntity.amount)) {
      return json({ error: "Invalid captured-payment payload." }, 400);
    }

    const admin = adminClient();
    const { data: payment, error: lookupError } = await admin.from("payments")
      .select("booking_id,amount_inr,provider_order_id")
      .eq("provider", "razorpay").eq("provider_order_id", orderId).maybeSingle();
    if (lookupError || !payment) return json({ error: "No matching payment order." }, 404);
    if (Number(payment.amount_inr) * 100 !== Number(paymentEntity.amount)) return json({ error: "Webhook amount mismatch." }, 409);

    const remoteResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
      headers: { Authorization: razorpayAuth(keyId, keySecret) },
    });
    const remote = await remoteResponse.json();
    if (!remoteResponse.ok || remote.status !== "captured" || remote.order_id !== orderId ||
        remote.currency !== "INR" || Number(remote.amount) !== Number(payment.amount_inr) * 100) {
      return json({ error: "Razorpay API verification failed." }, 409);
    }

    const { data: confirmation, error: confirmError } = await admin.rpc("confirm_booking_payment", {
      p_booking_id: payment.booking_id,
      p_provider: "razorpay",
      p_provider_order_id: orderId,
      p_provider_payment_id: paymentId,
      p_webhook_event_id: eventId,
      p_amount_inr: Number(payment.amount_inr),
    });
    if (confirmError) return json({ error: "Captured payment requires booking reconciliation.", detail: confirmError.message }, 500);
    return json({ received: true, ...confirmation });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected webhook error" }, 500);
  }
});
