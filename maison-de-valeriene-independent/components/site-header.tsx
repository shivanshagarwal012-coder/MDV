"use client";

import Link from "next/link";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart-provider";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  return (
    <>
      <div className="announcement">CLASSICAL FORMS · CONTEMPORARY UNIFORM</div>
      <header className="site-header">
        <Link href="/" className="wordmark" aria-label="Maison De Valeriene home">MAISON DE VALERIENE</Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/">Home</Link><Link href="/collections">Collection</Link><Link href="/about">The Maison</Link><Link href="/contact">Contact</Link>
        </nav>
        <div className="header-actions">
          <Link href="/cart" className="icon-link" aria-label={`Shopping bag with ${count} items`}><ShoppingBag size={18} strokeWidth={1.5}/><span className="bag-count">{count}</span></Link>
          <button className="menu-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        </div>
      </header>
      {open && <nav className="mobile-nav" aria-label="Mobile navigation"><Link onClick={() => setOpen(false)} href="/">Home</Link><Link onClick={() => setOpen(false)} href="/collections">Collection</Link><Link onClick={() => setOpen(false)} href="/about">The Maison</Link><Link onClick={() => setOpen(false)} href="/contact">Contact</Link></nav>}
    </>
  );
}
