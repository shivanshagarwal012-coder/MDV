import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">MAISON DE VALERIENE</div>
      <p className="footer-line">Antiquity, reimagined.</p>
      <div className="footer-links"><Link href="/about">The Maison</Link><Link href="/contact">Contact</Link><Link href="/policies">Policies</Link><Link href="mailto:maisondevaleriene@gmail.com">Email</Link></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Maison De Valeriene</span><span>INDIA · INR</span></div>
    </footer>
  );
}
