import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
export const metadata: Metadata = { title: "Your Bag" };
export default function CartPage() { return <section className="page-shell content-page"><div className="page-heading compact"><p className="eyebrow">MAISON DE VALERIENE</p><h1>Your bag.</h1></div><CartView/></section>; }
