import Link from "next/link";
import Logo from "./Logo";
import CookieSettingsLink from "./CookieSettingsLink";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Logo />
        <nav className="footer-nav" aria-label="Footer">
          <Link href="/">Blog</Link>
          <Link href="/services">Services</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <nav className="footer-legal" aria-label="Legal">
          <Link href="/imprint">Imprint</Link>
          <Link href="/privacy">Privacy</Link>
          <CookieSettingsLink />
        </nav>
        <p className="footer-copy">© {new Date().getFullYear()} FireDontHire</p>
      </div>
    </footer>
  );
}
