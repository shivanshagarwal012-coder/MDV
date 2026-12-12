import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
const updateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(2).max(140),
  description: z.string().min(10).max(4000),
  is_published: z.boolean(),
  variants: z.array(z.object({ id: z.string().uuid().optional(), size: z.string().min(1).max(20), price_rupees: z.number().positive().max(100000), inventory_quantity: z.number().int().min(0).max(10000), is_active: z.boolean() })).max(20),
});

export async function GET(request: Request) {
  if (!await isAuthorizedAdmin(request)) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  const supabase = getSupabaseAdmin(); if (!supabase) return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  const { data, error } = await supabase.from("products").select("*, product_variants(*)").order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load catalogue." }, { status: 500 });
  return NextResponse.json({ products: data || [] });
}

export async function PATCH(request: Request) {
  if (!await isAuthorizedAdmin(request)) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  const supabase = getSupabaseAdmin(); if (!supabase) return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  let body: z.infer<typeof updateSchema>;
  try { body = updateSchema.parse(await request.json()); } catch { return NextResponse.json({ error: "Check product title, description, sizes, prices and stock values." }, { status: 400 }); }
  if (body.is_published && !body.variants.some((variant) => variant.is_active && variant.price_rupees > 0 && variant.inventory_quantity > 0)) {
    return NextResponse.json({ error: "Add at least one active size with a price and positive stock before publishing." }, { status: 400 });
  }
  const { error: productError } = await supabase.from("products").update({ title: body.title, description: body.description, is_published: body.is_published, updated_at: new Date().toISOString() }).eq("id", body.id);
  if (productError) return NextResponse.json({ error: "Could not update product." }, { status: 500 });
  for (const variant of body.variants) {
    const values = { product_id: body.id, size: variant.size.trim(), price_paise: Math.round(variant.price_rupees * 100), inventory_quantity: variant.inventory_quantity, is_active: variant.is_active };
    const result = variant.id
      ? await supabase.from("product_variants").update(values).eq("id", variant.id).eq("product_id", body.id)
      : await supabase.from("product_variants").upsert(values, { onConflict: "product_id,size" });
    if (result.error) return NextResponse.json({ error: "Product saved, but size and stock details could not be saved." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
