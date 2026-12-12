import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
const schema = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string(), localOrderId: z.string().uuid() });

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin(); const keyId = process.env.RAZORPAY_KEY_ID; const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!supabase || !keyId || !keySecret) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });
  let body: z.infer<typeof schema>; try { body = schema.parse(await request.json()); } catch { return NextResponse.json({ error: "Invalid payment response." }, { status: 400 }); }

  const { data: order } = await supabase.from("orders").select("id,razorpay_order_id,status,total_paise").eq("id", body.localOrderId).single();
  if (!order || order.razorpay_order_id !== body.razorpay_order_id) return NextResponse.json({ error: "Order reference could not be verified." }, { status: 400 });
  const expected = createHmac("sha256", keySecret).update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest("hex");
  const expectedBuffer = Buffer.from(expected); const suppliedBuffer = Buffer.from(body.razorpay_signature);
  if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) return NextResponse.json({ error: "Payment signature did not match." }, { status: 400 });

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(body.razorpay_payment_id)}`, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
  const payment = await paymentResponse.json();
  if (!paymentResponse.ok || payment.order_id !== body.razorpay_order_id || payment.status !== "captured" || payment.currency !== "INR" || Number(payment.amount) !== Number(order.total_paise)) return NextResponse.json({ error: "Payment is not captured yet. Your order will be checked automatically; contact support if the amount was debited." }, { status: 409 });

  const { data: finalized, error } = await supabase.rpc("mdv_finalize_paid_order", { p_razorpay_order_id: body.razorpay_order_id, p_payment_id: body.razorpay_payment_id });
  if (error || finalized !== true) return NextResponse.json({ error: "Payment was received, but the order needs a manual stock check. Contact the Maison with your payment reference." }, { status: 409 });
  return NextResponse.json({ ok: true, orderId: order.id });
}
