import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 400 });
  const raw = await request.text();
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const expectedBuffer = Buffer.from(expected); const suppliedBuffer = Buffer.from(signature);
  if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  const event = JSON.parse(raw); const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  if (event.event === "payment.captured") {
    const entity = event.payload?.payment?.entity;
    if (!entity?.order_id || !entity?.id || entity.currency !== "INR") return NextResponse.json({ error: "Captured payment payload is incomplete." }, { status: 400 });
    const { data: order, error: orderError } = await supabase.from("orders").select("id,total_paise,status").eq("razorpay_order_id", entity.order_id).maybeSingle();
    if (orderError) return NextResponse.json({ error: "Could not load the matching order." }, { status: 500 });
    if (!order) return NextResponse.json({ error: "No local order matches this payment." }, { status: 404 });
    if (Number(entity.amount) !== Number(order.total_paise)) return NextResponse.json({ error: "Captured amount does not match the order total." }, { status: 400 });
    const { error: finalizeError } = await supabase.rpc("mdv_finalize_paid_order", { p_razorpay_order_id: entity.order_id, p_payment_id: entity.id });
    if (finalizeError) return NextResponse.json({ error: "Could not finalise the captured order." }, { status: 500 });
  } else if (event.event === "payment.failed") {
    const entity = event.payload?.payment?.entity;
    if (entity?.order_id) {
      const { error } = await supabase.from("orders").update({ status: "payment_failed" }).eq("razorpay_order_id", entity.order_id).eq("status", "pending");
      if (error) return NextResponse.json({ error: "Could not record failed payment." }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
