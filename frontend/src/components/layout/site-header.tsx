"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, Menu, ShoppingBag, UserRound, X, LoaderCircle, ClipboardList, Bell, MessageCircle, Star, CreditCard, Settings2, LifeBuoy } from "lucide-react";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

const links = [
  { href: "/#menu", label: "Menu" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { toast } = useToast();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      if (refreshToken) await authApi.logout({ refreshToken });
      toast("success", "Signed out", "You have been signed out successfully.");
    } catch {
      toast("info", "Signed out locally", "The server could not confirm token revocation. Please sign in again.");
    } finally {
      clearSession();
      setMenuOpen(false);
      router.replace("/");
      router.refresh();
    }
  };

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
            <Link key={link.href} href={link.href} className="text-sm font-semibold text-foreground/80 transition hover:text-primary">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              {user.role === "CUSTOMER" && <><Link href="/cart" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><ShoppingBag className="size-4"/> Cart</Link><Link href="/orders" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><ClipboardList className="size-4"/> Orders</Link><Link href="/messages" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><MessageCircle className="size-4"/> Messages</Link><Link href="/notifications" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><Bell className="size-4"/> Alerts</Link><Link href="/reviews" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><Star className="size-4"/> Reviews</Link><Link href="/payments" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><CreditCard className="size-4"/> Payments</Link><Link href="/support" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><LifeBuoy className="size-4"/> Help</Link><Link href="/notification-settings" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><Settings2 className="size-4"/> Preferences</Link><Link href="/account" className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"><UserRound className="size-4" /> My account</Link></>}
              <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-semibold text-foreground">
                <UserRound className="size-4 text-primary" />
                <span className="max-w-36 truncate">{user.fullName}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-bold text-foreground transition hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive disabled:opacity-60"
              >
                {loggingOut ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="rounded-full px-5 py-2.5 text-sm font-bold text-foreground transition hover:bg-muted">Log in</Link>
              <Link href="/auth/register" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95">
                Get started <ArrowRight className="size-4" />
              </Link>
            </>
          )}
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
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="border-t border-border bg-background px-5 py-4 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-muted">
                {link.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-border pt-3">
              {user ? (
                <div className="space-y-3">
                  <p className="px-3 text-sm font-semibold text-foreground">Signed in as {user.fullName}</p>
                  {user.role === "CUSTOMER" && <><Link href="/cart" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">My cart</Link><Link href="/orders" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">My orders</Link><Link href="/messages" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">Messages</Link><Link href="/notifications" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">Notifications</Link><Link href="/reviews" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">My reviews</Link><Link href="/payments" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">Payment history</Link><Link href="/support" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">Customer support</Link><Link href="/notification-settings" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">Notification preferences</Link><Link href="/account" onClick={() => setMenuOpen(false)} className="block rounded-xl border border-border px-4 py-3 text-sm font-bold text-foreground">My account</Link></>}
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-bold text-foreground disabled:opacity-60"
                  >
                    {loggingOut ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
                    {loggingOut ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/auth/login" onClick={() => setMenuOpen(false)} className="rounded-full border border-border px-4 py-3 text-center text-sm font-bold text-foreground">Log in</Link>
                  <Link href="/auth/register" onClick={() => setMenuOpen(false)} className="rounded-full bg-primary px-4 py-3 text-center text-sm font-bold text-primary-foreground">Get started</Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
