"use client";

import Script from "next/script";
import { FormEvent, useState } from "react";
import { useCart } from "@/components/cart-provider";
import { formatINRFromPaise } from "@/lib/money";
import type { ShippingAddress } from "@/lib/types";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void }; } }

export function CheckoutForm() {
  const { items, subtotalPaise, clear } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [address, setAddress] = useState<ShippingAddress>({ name: "", email: "", phone: "", address1: "", address2: "", city: "", state: "", postalCode: "" });
  const update = (key: keyof ShippingAddress, value: string) => setAddress((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!items.length) return setError("Your bag is empty.");
    if (!window.Razorpay) return setError("Payment checkout is not loaded. Refresh and try again.");
    setLoading(true);
    try {
      const response = await fetch("/api/checkout/create-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: items.map(({ variantId, quantity }) => ({ variantId, quantity })), customer: address }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to start checkout.");
      const razorpay = new window.Razorpay({
        key: payload.keyId,
        amount: payload.amount,
        currency: "INR",
        name: "Maison De Valeriene",
        description: "Collection 001",
        order_id: payload.razorpayOrderId,
        prefill: { name: address.name, email: address.email, contact: address.phone },
        theme: { color: "#a52b32" },
        handler: async (payment: Record<string, string>) => {
          const verify = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payment, localOrderId: payload.localOrderId }) });
          const result = await verify.json();
          if (!verify.ok) { setError(result.error || "Payment verification needs attention. Contact the Maison before retrying."); return; }
          clear(); window.location.href = `/checkout/success?order=${encodeURIComponent(payload.localOrderId)}`;
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      razorpay.open();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Checkout failed. Try again.");
      setLoading(false);
    }
  }

  const fields: Array<{ key: keyof ShippingAddress; label: string; type?: string; required?: boolean }> = [
    { key: "name", label: "Full name" }, { key: "email", label: "Email", type: "email" }, { key: "phone", label: "Phone number", type: "tel" }, { key: "address1", label: "Address line 1" }, { key: "address2", label: "Landmark / apartment (optional)", required: false }, { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "postalCode", label: "PIN code" },
  ];

  return <>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    <form className="checkout-form" onSubmit={submit}>
      <div className="checkout-form-grid">
        {fields.map((field) => <label className="form-field" key={field.key}><span>{field.label}</span><input required={field.required !== false} type={field.type || "text"} autoComplete="on" value={address[field.key] || ""} onChange={(event) => update(field.key, event.target.value)} /></label>)}
      </div>
      <div className="checkout-totals"><span>Subtotal</span><strong>{formatINRFromPaise(subtotalPaise)}</strong><span>Shipping</span><strong>Calculated at checkout</strong></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary checkout-submit" disabled={loading || !items.length}>{loading ? "PREPARING SECURE CHECKOUT…" : "CONTINUE TO SECURE PAYMENT"}</button>
      <p className="microcopy">Payments are processed securely by Razorpay. Final shipping and tax configuration is required before launch.</p>
    </form>
  </>;
}
