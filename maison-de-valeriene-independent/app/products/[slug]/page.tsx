import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/products";
import { AddToCart } from "@/components/add-to-cart";
import { formatINRFromPaise } from "@/lib/money";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const product = await getProductBySlug(slug);
  return product ? { title: product.title, description: product.description } : { title: "Piece not found" };
}
export default async function ProductPage({ params }: Props) {
  const { slug } = await params; const product = await getProductBySlug(slug); if (!product) notFound();
  const prices = product.variants.map((item) => item.price_paise).filter((price): price is number => price !== null && price > 0);
  const gallery = product.gallery_images.length ? product.gallery_images : [product.hero_image];
  return <section className="product-detail page-shell"><div className="product-gallery">{gallery.map((image, index) => <div className="product-gallery-image" key={`${image}-${index}`}><Image src={image} alt={`${product.title} view ${index + 1}`} fill sizes="(max-width: 800px) 100vw, 58vw" priority={index === 0}/></div>)}</div><div className="product-information"><p className="eyebrow">COLLECTION 001 · {product.collection_name.toUpperCase()}</p><h1>{product.title}</h1><p className="product-subtitle">{product.subtitle}</p><p className="product-detail-price">{prices.length ? formatINRFromPaise(Math.min(...prices)) : "PRICE TO BE ANNOUNCED"}</p><div className="detail-rule"/><p className="product-description">{product.description}</p><AddToCart product={product}/><div className="product-notes"><details><summary>THE DESIGN</summary><p>Classical sculpture, archival references and contemporary graphic language.</p></details><details><summary>FIT & SIZING</summary><p>Fit, garment measurements and size availability will be published once final product specifications are confirmed.</p></details><details><summary>DELIVERY & RETURNS</summary><p>Delivery and return terms will be shown here before checkout is enabled.</p></details></div></div></section>;
}
