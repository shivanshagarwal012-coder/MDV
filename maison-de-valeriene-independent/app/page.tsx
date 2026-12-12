import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getProducts();
  return <>
    <section className="home-hero">
      <Image src="/images/winged-victory-hero.png" alt="Weathered marble Winged Victory sculpture in a shadowed classical setting" fill priority sizes="100vw" className="home-hero-image"/>
      <div className="home-hero-shade"/>
      <div className="home-hero-copy"><p className="eyebrow">CLASSICAL FORMS · CONTEMPORARY UNIFORM</p><h1>The new<br/>classics.</h1><p>A modern uniform shaped by the enduring language of classical art.</p><Link className="button button-primary" href="#first-edition">DISCOVER THE FIRST EDITION <span>↗</span></Link></div>
      <div className="hero-meta"><span>MAISON DE VALERIENE</span><span>COLLECTION 001</span></div>
    </section>
    <section className="editorial-intro page-shell" id="first-edition"><div><p className="eyebrow">COLLECTION 001 · FATE & GLORY</p><h2>Two studies.<br/>One point of view.</h2></div><p className="intro-copy">Classical symbols of conviction and victory, reworked for the everyday. A first edition in monochrome, red and black.</p></section>
    <section className="product-grid page-shell" aria-label="First collection pieces">{products.map((product) => <ProductCard key={product.slug} product={product}/>)}</section>
    <section className="manifesto"><div className="manifesto-inner"><p className="eyebrow">MAISON DE VALERIENE</p><h2>Antiquity,<br/>reimagined.</h2><p>Not a replica of the past. A new expression of its enduring forms.</p></div></section>
    <section className="newsletter-strip"><p className="eyebrow">LETTERS FROM THE MAISON</p><p>Collection notes and first access to new releases.</p><a href="mailto:maisondevaleriene@gmail.com" className="text-link">GET IN TOUCH <span>↗</span></a></section>
  </>;
}
