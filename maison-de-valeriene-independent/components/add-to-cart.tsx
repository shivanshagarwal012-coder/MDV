"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import type { Product, ProductVariant } from "@/lib/types";

export function AddToCart({ product }: { product: Product }) {
  const activeVariants = product.variants.filter((variant) => variant.is_active && variant.price_paise !== null && variant.price_paise > 0 && variant.inventory_quantity > 0);
  const [variantId, setVariantId] = useState(activeVariants[0]?.id || "");
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const selected = activeVariants.find((variant) => variant.id === variantId) as ProductVariant | undefined;

  if (!activeVariants.length) {
    return <div className="availability-note"><span className="availability-dot"/> PURCHASES OPEN WHEN PRICING & SIZES ARE CONFIRMED</div>;
  }

  return <div className="purchase-controls">
    <label className="field-label" htmlFor={`size-${product.id}`}>SELECT SIZE</label>
    <select id={`size-${product.id}`} value={variantId} onChange={(event) => setVariantId(event.target.value)} className="field-select">
      {activeVariants.map((variant) => <option key={variant.id} value={variant.id}>{variant.size}</option>)}
    </select>
    <button className="button button-primary add-button" disabled={!selected} onClick={() => {
      if (!selected || selected.price_paise == null) return;
      add({ productId: product.id, slug: product.slug, title: product.title, image: product.hero_image, variantId: selected.id, size: selected.size, pricePaise: selected.price_paise, quantity: 1 });
      setAdded(true); window.setTimeout(() => setAdded(false), 1800);
    }}><ShoppingBag size={16}/>{added ? "ADDED TO BAG" : "ADD TO BAG"}</button>
  </div>;
}
