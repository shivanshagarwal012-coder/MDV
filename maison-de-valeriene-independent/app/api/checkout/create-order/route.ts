import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
const bodySchema = z.object({
  items: z.array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(10),
  customer: z.object({ name: z.string().min(2).max(120), email: z.string().email(), phone: z.string().min(8).max(20), address1: z.string().min(4).max(200), address2: z.string().max(200).optional(), city: z.string().min(2).max(100), state: z.string().min(2).max(100), postalCode: z.string().min(5).max(10) }),
});

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const shippingSetting = process.env.SHIPPING_FLAT_RATE_PAISE;
  const shippingPaise = shippingSetting && shippingSetting.trim() !== "" ? Number(shippingSetting) : Number.NaN;
  if (!supabase || !keyId || !keySecret || !Number.isSafeInteger(shippingPaise) || shippingPaise < 0) {
    return NextResponse.json({ error: "Online checkout is not configured yet. Please contact the Maison." }, { status: 503 });
  }

  let parsed: z.infer<typeof bodySchema>;
  try { parsed = bodySchema.parse(await request.json()); }
  catch { return NextResponse.json({ error: "Check your delivery details and bag items." }, { status: 400 }); }

  const variantIds = parsed.items.map((item) => item.variantId);
  if (new Set(variantIds).size !== variantIds.length) return NextResponse.json({ error: "Duplicate size entries are not allowed." }, { status: 400 });

  const { data: variants, error: variantError } = await supabase
    .from("product_variants")
    .select("id,size,price_paise,inventory_quantity,is_active,products!inner(id,slug,title,hero_image,is_published)")
    .in("id", variantIds);
  if (variantError || !variants || variants.length !== parsed.items.length) return NextResponse.json({ error: "One or more selected sizes are no longer available." }, { status: 409 });

  const orderLines = parsed.items.map((item) => {
    const variant = variants.find((row: any) => row.id === item.variantId) as any;
    if (!variant || !variant.is_active || !variant.products?.is_published || !Number.isSafeInteger(Number(variant.price_paise)) || Number(variant.price_paise) <= 0 || Number(variant.inventory_quantity) < item.quantity) return null;
    return { variantId: variant.id, productId: variant.products.id, productTitle: variant.products.title, size: variant.size, quantity: item.quantity, unitPrice: Number(variant.price_paise) };
  });
  if (orderLines.some((line) => line === null)) return NextResponse.json({ error: "A selected size is unavailable or not fully configured. Please refresh your bag." }, { status: 409 });

  const subtotalPaise = orderLines.reduce((total, line) => total + line!.unitPrice * line!.quantity, 0);
  const totalPaise = subtotalPaise + shippingPaise;
  const { data: order, error: orderError } = await supabase.from("orders").insert({
    status: "pending", customer_name: parsed.customer.name, customer_email: parsed.customer.email, customer_phone: parsed.customer.phone,
    shipping_address: { address1: parsed.customer.address1, address2: parsed.customer.address2 || "", city: parsed.customer.city, state: parsed.customer.state, postal_code: parsed.customer.postalCode, country: "India" },
    subtotal_paise: subtotalPaise, shipping_paise: shippingPaise, total_paise: totalPaise,
  }).select("id").single();
  if (orderError || !order) return NextResponse.json({ error: "Unable to create your order. Please try again." }, { status: 500 });

  const { error: itemError } = await supabase.from("order_items").insert(orderLines.map((line) => ({ order_id: order.id, product_id: line!.productId, product_variant_id: line!.variantId, product_title: line!.productTitle, size: line!.size, quantity: line!.quantity, unit_price_paise: line!.unitPrice })));
  if (itemError) { await supabase.from("orders").update({ status: "payment_failed" }).eq("id", order.id); return NextResponse.json({ error: "Unable to save your order items." }, { status: 500 }); }

  const receipt = `MDV-${String(order.id).replaceAll("-", "").slice(0, 18)}`;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const paymentResponse = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: totalPaise, currency: "INR", receipt, notes: { mdv_order_id: order.id } }), cache: "no-store",
  });
  const paymentOrder = await paymentResponse.json();
  if (!paymentResponse.ok || !paymentOrder.id) { await supabase.from("orders").update({ status: "payment_failed" }).eq("id", order.id); return NextResponse.json({ error: "Payment gateway could not start checkout." }, { status: 502 }); }
  const { error: updateError } = await supabase.from("orders").update({ razorpay_order_id: paymentOrder.id }).eq("id", order.id);
  if (updateError) return NextResponse.json({ error: "Payment was prepared but the order reference could not be saved. Contact support before retrying." }, { status: 500 });

  return NextResponse.json({ keyId, amount: totalPaise, razorpayOrderId: paymentOrder.id, localOrderId: order.id });
}
