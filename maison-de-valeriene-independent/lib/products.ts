import { previewProducts } from "@/lib/catalog";
import { getSupabasePublic } from "@/lib/supabase";
import type { Product } from "@/lib/types";

function mapProduct(row: any): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    short_title: row.short_title || row.title,
    subtitle: row.subtitle || "",
    description: row.description || "",
    collection_name: row.collection_name || "Fate & Glory",
    hero_image: row.hero_image || "",
    gallery_images: Array.isArray(row.gallery_images) ? row.gallery_images : [],
    is_published: Boolean(row.is_published),
    is_featured: Boolean(row.is_featured),
    variants: Array.isArray(row.product_variants)
      ? row.product_variants.map((variant: any) => ({
          id: variant.id,
          size: variant.size,
          price_paise: variant.price_paise == null ? null : Number(variant.price_paise),
          inventory_quantity: Number(variant.inventory_quantity || 0),
          is_active: Boolean(variant.is_active),
          sku: variant.sku,
        }))
      : [],
  };
}

export async function getProducts(): Promise<Product[]> {
  const supabase = getSupabasePublic();
  if (!supabase) return previewProducts;

  const { data, error } = await supabase
    .from("products")
    .select("*, product_variants(*)")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (error || !data || data.length === 0) return previewProducts;
  return data.map(mapProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const supabase = getSupabasePublic();
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!error && data) return mapProduct(data);
  }
  return previewProducts.find((product) => product.slug === slug);
}
