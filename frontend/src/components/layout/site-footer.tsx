import Link from "next/link";
import { ShoppingBag } from "lucide-react";

const footerLinks = [
  { href: "/kitchens", label: "Explore kitchens" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border/80 bg-card/75 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="brand-gradient flex size-9 items-center justify-center rounded-xl text-white">
            <ShoppingBag className="size-4" />
          </span>
          <div>
            <p className="font-extrabold tracking-tight text-foreground">
              FoodOrder<span className="text-primary">System</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground">
              Discover local. Eat well.
            </p>
          </div>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-3">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-muted-foreground transition hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="text-xs font-medium text-muted-foreground">
          © {new Date().getFullYear()} FoodOrderSystem. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
