import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://maisondevaleriene.com"),
  title: { default: "Maison De Valeriene — Classical Forms, Contemporary Uniform", template: "%s — Maison De Valeriene" },
  description: "Greek and Roman art reinterpreted through contemporary oversized streetwear. Discover the first edition from Maison De Valeriene.",
  openGraph: { title: "Maison De Valeriene", description: "Antiquity, reimagined.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body><CartProvider><SiteHeader/><main>{children}</main><SiteFooter/></CartProvider></body></html>;
}
