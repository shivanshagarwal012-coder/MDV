"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatINRFromPaise } from "@/lib/money";

export function CartView() {
  const { items, subtotalPaise, remove, setQuantity } = useCart();
  if (!items.length) return <div className="empty-state"><p className="eyebrow">YOUR BAG</p><h2>Nothing here. Yet.</h2><p>Explore the first edition and find your piece.</p><Link className="button button-primary" href="/collections">DISCOVER THE COLLECTION</Link></div>;
  return <div className="cart-layout"><div className="cart-lines">{items.map((item) => <article className="cart-line" key={item.variantId}><div className="cart-line-image"><Image src={item.image} alt={item.title} fill sizes="140px"/></div><div className="cart-line-info"><p className="eyebrow">{item.size} · OVERSIZED</p><h3>{item.title}</h3><p>{formatINRFromPaise(item.pricePaise)}</p><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => setQuantity(item.variantId, item.quantity - 1)}><Minus size={13}/></button><span>{item.quantity}</span><button aria-label="Increase quantity" onClick={() => setQuantity(item.variantId, item.quantity + 1)}><Plus size={13}/></button></div></div><button className="remove-line" aria-label={`Remove ${item.title}`} onClick={() => remove(item.variantId)}><X size={17}/></button></article>)}</div><aside className="cart-summary"><p className="eyebrow">ORDER SUMMARY</p><div className="summary-line"><span>Subtotal</span><strong>{formatINRFromPaise(subtotalPaise)}</strong></div><div className="summary-line"><span>Shipping</span><span>Calculated at checkout</span></div><Link href="/checkout" className="button button-primary">PROCEED TO CHECKOUT</Link><p className="microcopy">Shipping charges and delivery details are confirmed before payment.</p></aside></div>;
}
