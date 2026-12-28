"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, ShoppingBag, X } from "lucide-react";

const links = [
  { href: "/kitchens", label: "Explore kitchens" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="FoodOrderSystem home">
          <span className="brand-gradient flex size-10 items-center justify-center rounded-2xl text-white shadow-lg shadow-primary/20">
            <ShoppingBag className="size-5" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-foreground">
            FoodOrder<span className="text-primary">System</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-foreground/80 transition hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/auth/login"
            className="rounded-full px-5 py-2.5 text-sm font-bold text-foreground transition hover:bg-muted"
          >
            Log in
          </Link>
          <Link
            href="/auth/register"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95"
          >
            Get started <ArrowRight className="size-4" />
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground md:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-border bg-background px-5 py-4 shadow-lg md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <Link
                href="/auth/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-full border border-border px-4 py-3 text-center text-sm font-bold text-foreground"
              >
                Log in
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setMenuOpen(false)}
                className="rounded-full bg-primary px-4 py-3 text-center text-sm font-bold text-primary-foreground"
              >
                Get started
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
