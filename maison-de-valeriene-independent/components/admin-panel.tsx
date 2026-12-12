"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { formatINRFromPaise } from "@/lib/money";

type VariantDraft = { id?: string; size: string; price_rupees: string; inventory_quantity: string; is_active: boolean };
type ProductDraft = { id: string; slug: string; title: string; description: string; is_published: boolean; variants: VariantDraft[] };
type OrderRow = { id: string; status: string; customer_name: string; customer_email: string; total_paise: number; created_at: string; order_items?: Array<{ product_title: string; size: string; quantity: number }> };

export function AdminPanel() {
  const supabase = getSupabaseBrowser();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [token, setToken] = useState(""); const [products, setProducts] = useState<ProductDraft[]>([]); const [orders, setOrders] = useState<OrderRow[]>([]);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");

  async function load(accessToken: string) {
    const [catalogResult, orderResult] = await Promise.all([
      fetch("/api/admin/catalog", { headers: { Authorization: `Bearer ${accessToken}` } }),
      fetch("/api/admin/orders", { headers: { Authorization: `Bearer ${accessToken}` } }),
    ]);
    if (!catalogResult.ok) throw new Error("This account is not configured as a store administrator.");
    const catalog = await catalogResult.json(); const orderData = orderResult.ok ? await orderResult.json() : { orders: [] };
    setProducts((catalog.products || []).map((product: any) => ({ id: product.id, slug: product.slug, title: product.title, description: product.description || "", is_published: product.is_published, variants: (product.product_variants || []).map((variant: any) => ({ id: variant.id, size: variant.size, price_rupees: variant.price_paise == null ? "" : String(Number(variant.price_paise) / 100), inventory_quantity: String(variant.inventory_quantity), is_active: Boolean(variant.is_active) })) })));
    setOrders(orderData.orders || []);
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const currentToken = data.session?.access_token;
      if (currentToken) { setToken(currentToken); load(currentToken).catch((error) => setMessage(error.message)); }
    });
  // Auth client is a singleton; load is intentionally called once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    if (!supabase) { setMessage("Add the Supabase URL and anon key to the project environment first."); setBusy(false); return; }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) { setMessage(error?.message || "Sign-in failed."); setBusy(false); return; }
    setToken(data.session.access_token);
    try { await load(data.session.access_token); } catch (caught) { setMessage(caught instanceof Error ? caught.message : "Unable to load admin panel."); }
    setBusy(false);
  }

  async function signOut() { await supabase?.auth.signOut(); setToken(""); setProducts([]); setOrders([]); }

  function updateProduct(id: string, patch: Partial<ProductDraft>) { setProducts((current) => current.map((product) => product.id === id ? { ...product, ...patch } : product)); }
  function updateVariant(id: string, index: number, patch: Partial<VariantDraft>) { setProducts((current) => current.map((product) => product.id === id ? { ...product, variants: product.variants.map((variant, i) => i === index ? { ...variant, ...patch } : variant) } : product)); }
  function addVariant(id: string) { setProducts((current) => current.map((product) => product.id === id ? { ...product, variants: [...product.variants, { size: "", price_rupees: "", inventory_quantity: "0", is_active: true }] } : product)); }

  async function saveProduct(product: ProductDraft) {
    setBusy(true); setMessage("");
    const payload = { ...product, variants: product.variants.filter((variant) => variant.size.trim()).map((variant) => ({ ...(variant.id ? { id: variant.id } : {}), size: variant.size, price_rupees: Number(variant.price_rupees), inventory_quantity: Number(variant.inventory_quantity), is_active: variant.is_active })) };
    const response = await fetch("/api/admin/catalog", { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json(); setMessage(response.ok ? `${product.title} saved.` : data.error || "Save failed."); setBusy(false);
    if (response.ok) await load(token);
  }

  if (!token) return <div className="admin-login"><p className="eyebrow">PRIVATE STORE ADMINISTRATION</p><h1>Sign in.</h1><form onSubmit={signIn} className="checkout-form"><label className="form-field">Email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)}/></label><label className="form-field">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)}/></label><button className="button button-primary" disabled={busy}>{busy ? "SIGNING IN…" : "SIGN IN"}</button>{message && <p className="form-error">{message}</p>}<p className="microcopy">Create the user in Supabase Auth, then set its profile `is_admin` flag to true using the setup SQL in README.</p></form></div>;

  return <div className="admin-panel"><div className="admin-heading"><div><p className="eyebrow">PRIVATE STORE ADMINISTRATION</p><h1>Maison console.</h1></div><button className="button button-ghost" onClick={signOut}>SIGN OUT</button></div>{message && <p className="admin-message">{message}</p>}<h2>Product catalogue</h2>{products.map((product) => <section className="admin-product" key={product.id}><div className="admin-product-head"><div><p className="eyebrow">{product.slug}</p><h3>{product.title}</h3></div><label className="admin-publish"><input type="checkbox" checked={product.is_published} onChange={(event) => updateProduct(product.id, { is_published: event.target.checked })}/> Published</label></div><label className="form-field">Product title<input value={product.title} onChange={(event) => updateProduct(product.id, { title: event.target.value })}/></label><label className="form-field">Description<textarea rows={3} value={product.description} onChange={(event) => updateProduct(product.id, { description: event.target.value })}/></label><div className="admin-variants"><div className="admin-variants-head"><strong>Sizes, prices and stock</strong><button type="button" className="text-link" onClick={() => addVariant(product.id)}>ADD SIZE +</button></div>{product.variants.map((variant, index) => <div className="admin-variant-row" key={`${product.id}-${index}`}><input aria-label="Size" placeholder="Size e.g. M" value={variant.size} onChange={(event) => updateVariant(product.id, index, { size: event.target.value })}/><input aria-label="Price in rupees" placeholder="Price ₹" type="number" min="1" step="1" value={variant.price_rupees} onChange={(event) => updateVariant(product.id, index, { price_rupees: event.target.value })}/><input aria-label="Stock quantity" placeholder="Stock" type="number" min="0" value={variant.inventory_quantity} onChange={(event) => updateVariant(product.id, index, { inventory_quantity: event.target.value })}/><label><input type="checkbox" checked={variant.is_active} onChange={(event) => updateVariant(product.id, index, { is_active: event.target.checked })}/> Active</label></div>)}</div><button className="button button-primary" disabled={busy} onClick={() => saveProduct(product)}>SAVE PRODUCT</button></section>)}<h2>Recent orders</h2><div className="admin-orders">{orders.length ? orders.map((order) => <article className="admin-order" key={order.id}><div><strong>{order.customer_name}</strong><small>{order.customer_email}</small><small>{order.order_items?.map((item) => `${item.product_title} · ${item.size} × ${item.quantity}`).join(", ")}</small></div><div className="admin-order-right"><strong>{formatINRFromPaise(Number(order.total_paise))}</strong><small>{order.status.toUpperCase()}</small></div></article>) : <p className="microcopy">No orders have been placed.</p>}</div></div>;
}
