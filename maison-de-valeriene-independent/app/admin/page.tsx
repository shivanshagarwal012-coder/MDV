import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin-panel";
export const metadata: Metadata = { title: "Store Admin", robots: { index: false, follow: false } };
export default function AdminPage() { return <section className="page-shell content-page admin-page"><AdminPanel/></section>; }
