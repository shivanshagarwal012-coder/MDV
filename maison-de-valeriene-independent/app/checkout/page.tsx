import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
export const metadata: Metadata = { title: "Secure Checkout" };
export default function CheckoutPage() { return <section className="page-shell content-page narrow-page"><div className="page-heading compact"><p className="eyebrow">THE FINAL STEP</p><h1>Checkout.</h1><p>Enter your delivery details. Payment is handled securely through Razorpay.</p></div><CheckoutForm/></section>; }
