import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatINRFromPaise } from "@/lib/money";

export function ProductCard({ product }: { product: Product }) {
  const prices = product.variants.map((variant) => variant.price_paise).filter((price): price is number => price !== null && price > 0);
  const price = prices.length ? Math.min(...prices) : null;
  return (
    <article className="product-card">
      <Link className="product-card-image" href={`/products/${product.slug}`}>
        <Image src={product.hero_image} alt={product.title} fill sizes="(max-width: 700px) 100vw, 50vw" />
        <span className="product-index">{product.slug === "fortune-favours-the-bold" ? "01 / AMBITION" : "02 / VICTORY"}</span>
      </Link>
      <div className="product-card-info"><div><h3><Link href={`/products/${product.slug}`}>{product.title}</Link></h3><p>{product.subtitle}</p></div><div className="product-price">{price ? formatINRFromPaise(price) : "PRICE TO BE ANNOUNCED"}</div></div>
      <Link className="text-link" href={`/products/${product.slug}`}>Explore piece <span>↗</span></Link>
    </article>
  );
}
