import type { Metadata } from "next";
import { ProductCard } from "@/components/product-card";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "The Collection", description: "Explore the first edition from Maison De Valeriene." };
export default async function CollectionsPage() {
  const products = await getProducts();
  return <section className="page-shell content-page"><div className="page-heading"><p className="eyebrow">MAISON DE VALERIENE / EDITIONS</p><h1>The first edition.</h1><p>Classical references. Contemporary form. A considered wardrobe of graphic essentials.</p></div><div className="product-grid">{products.map((product) => <ProductCard key={product.slug} product={product}/>)}</div></section>;
}
