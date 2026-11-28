"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import ContactLink from "./ContactLink";
import { ArrowRight, Close, Menu, Search } from "./icons";

const nav = [
  { href: "/", label: "Blog", match: (p: string) => p === "/" || p.startsWith("/blog") },
  { href: "/services", label: "Services", match: (p: string) => p.startsWith("/services") },
  { href: "/about", label: "About", match: (p: string) => p.startsWith("/about") },
  { href: "/contact", label: "Contact", match: (p: string) => p.startsWith("/contact") },
];

export default function Header({ userSlot }: { userSlot?: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />

        <nav className={`main-nav ${open ? "is-open" : ""}`} aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${item.match(pathname) ? "active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
          <ContactLink cta="nav_get_in_touch_mobile" className="btn btn-primary nav-cta-mobile">
            Get in Touch <ArrowRight />
          </ContactLink>
        </nav>

        <div className="header-actions">
          <Link href="/blog" className="icon-btn" aria-label="Search articles">
            <Search />
          </Link>
          {userSlot}
          <ContactLink cta="header_get_in_touch" className="btn btn-primary header-cta">
            Get in Touch <ArrowRight />
          </ContactLink>
          <button
            className="icon-btn menu-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <Close /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
