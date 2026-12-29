"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity, Bell, ChefHat, ChevronDown, ChevronLeft, ClipboardList, LayoutDashboard,
  LogOut, Menu, MessageSquare, Package, Settings, ShoppingBasket, Star, Truck,
  Users, Wallet, X, LoaderCircle, Tags, Utensils,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

const navigation = [
  { label: "Overview", href: "/kitchen", icon: LayoutDashboard },
  { label: "Orders", href: "/kitchen/orders", icon: ClipboardList },
  { label: "Menu items", href: "/kitchen/menu", icon: Utensils },
  { label: "Categories", href: "/kitchen/categories", icon: Tags },
  { label: "Inventory", href: "/kitchen/inventory", icon: ShoppingBasket },
  { label: "Delivery", href: "/kitchen/delivery", icon: Truck },
  { label: "Customers", href: "/kitchen/customers", icon: Users },
  { label: "Reviews", href: "/kitchen/reviews", icon: Star },
  { label: "Payments & earnings", href: "/kitchen/earnings", icon: Wallet },
  { label: "Staff", href: "/kitchen/staff", icon: Users },
  { label: "Messages", href: "/kitchen/messages", icon: MessageSquare },
  { label: "Reports", href: "/kitchen/reports", icon: Activity },
];

const settingsNavigation = [
  { label: "Kitchen profile", href: "/kitchen/profile", icon: ChefHat },
  { label: "Operating settings", href: "/kitchen/settings", icon: Settings },
];

export function KitchenShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { toast } = useToast();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      if (refreshToken) await authApi.logout({ refreshToken });
      toast("success", "Signed out", "Your kitchen session has been securely closed.");
    } catch {
      toast("info", "Signed out locally", "The server could not confirm token revocation. Please sign in again.");
    } finally {
      clearSession();
      router.replace("/auth/login");
      router.refresh();
    }
  };

  const displayName = user?.fullName?.trim() || "Kitchen team";
  const roleLabel = user?.role?.replaceAll("_", " ").toLowerCase() || "team member";
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "KT";

  const sidebar = (
    <aside className={cn(
      "flex h-full flex-col border-r border-black/5 bg-[#fffaf5]/95 px-3 py-5 text-[#292524] shadow-xl shadow-[#50301f]/5 backdrop-blur-2xl dark:border-white/10 dark:bg-[#211d1a]/95 dark:text-[#faf7f2]",
      collapsed ? "w-[88px]" : "w-[264px]",
    )}>
      <div className={cn("mb-8 flex items-center", collapsed ? "justify-center" : "justify-between px-2")}>
        <Link href="/kitchen" className="flex min-w-0 items-center gap-3" onClick={() => setMobileOpen(false)}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#54845b] text-white shadow-lg shadow-[#54845b]/25"><ChefHat size={22}/></span>
          {!collapsed && <span className="min-w-0"><span className="block truncate text-sm font-extrabold tracking-tight">FoodOrderSystem</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#9a8173]">Kitchen workspace</span></span>}
        </Link>
        {!collapsed && <button onClick={() => setCollapsed(true)} className="hidden rounded-lg p-2 text-[#8a786d] hover:bg-[#f3e8df] lg:block dark:hover:bg-white/10" aria-label="Collapse sidebar"><ChevronLeft size={17}/></button>}
      </div>
      {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18c80]">Manage kitchen</p>}
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Kitchen navigation">
        {navigation.map(({label,href,icon:Icon}) => {
          const active = href === "/kitchen" ? pathname === href : pathname.startsWith(href);
          return <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined}
            className={cn("group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
              active ? "bg-[#e6f0e3] text-[#376b40] shadow-sm dark:bg-[#29442e] dark:text-[#bce1c0]" : "text-[#65574f] hover:bg-[#f5eee8] hover:text-[#292524] dark:text-[#c4b8ae] dark:hover:bg-white/8 dark:hover:text-white",
              collapsed && "justify-center px-2")}>
            <Icon size={18} strokeWidth={active ? 2.4 : 1.9}/>{!collapsed && <span>{label}</span>}
            {active && !collapsed && <span className="ml-auto size-1.5 rounded-full bg-[#54845b]"/>}
          </Link>;
        })}
        <div className="my-5 border-t border-[#eaded4] dark:border-white/10"/>
        {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18c80]">Configuration</p>}
        {settingsNavigation.map(({label,href,icon:Icon}) => {
          const active = pathname.startsWith(href);
          return <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
              active ? "bg-[#e6f0e3] text-[#376b40] dark:bg-[#29442e] dark:text-[#bce1c0]" : "text-[#65574f] hover:bg-[#f5eee8] dark:text-[#c4b8ae] dark:hover:bg-white/8",
              collapsed && "justify-center px-2")}>
            <Icon size={18}/>{!collapsed && <span>{label}</span>}
          </Link>;
        })}
      </nav>
      <div className={cn("mt-5 rounded-2xl border border-[#eaded4] bg-white/70 p-3 dark:border-white/10 dark:bg-white/5",collapsed && "p-2")}>
        <div className={cn("flex items-center gap-2",collapsed && "justify-center")}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e4eee2] text-xs font-extrabold text-[#416d47] dark:bg-[#2d4932] dark:text-[#b7dfbd]">{initials}</span>
          {!collapsed && <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{displayName}</span><span className="block text-[10px] capitalize text-[#88776d]">{roleLabel}</span></span>}
          {!collapsed && <ChevronDown size={15} className="text-[#88776d]"/>}
        </div>
        <button type="button" onClick={handleLogout} disabled={loggingOut}
          className={cn("mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0d7cf] bg-[#fff4ef] px-3 py-2.5 text-xs font-bold text-[#a63f30] transition hover:bg-[#fce4dc] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#684236] dark:bg-[#35231e] dark:text-[#ffad9a]",collapsed && "px-2")}
          title={collapsed ? "Sign out" : undefined}>
          {loggingOut ? <LoaderCircle size={15} className="animate-spin"/> : <LogOut size={15}/>}
          {!collapsed && (loggingOut ? "Signing out..." : "Sign out")}
        </button>
      </div>
      {collapsed && <button onClick={() => setCollapsed(false)} className="mt-3 rounded-xl p-3 text-[#8a786d] hover:bg-[#f3e8df] dark:hover:bg-white/10" aria-label="Expand sidebar"><Menu size={18}/></button>}
    </aside>
  );

  return (
    <div className="min-h-screen text-foreground">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">{sidebar}</div>
      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/><div className="relative h-full w-[min(86vw,300px)]">{sidebar}<button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-[#8a786d]" aria-label="Close menu"><X size={18}/></button></div></div>}
      <div className={cn("min-h-screen transition-[padding] duration-200",collapsed ? "lg:pl-[88px]" : "lg:pl-[264px]")}>
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/70 bg-[#fffaf5]/80 px-4 backdrop-blur-2xl dark:border-white/10 dark:bg-[#171412]/80 sm:px-7">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl border border-[#eaded4] bg-white/70 p-2.5 text-[#5d4e45] lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-white" aria-label="Open navigation"><Menu size={19}/></button>
            <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18c80]">Kitchen workspace</p><p className="text-sm font-bold text-[#292524] dark:text-[#faf7f2]">Operations & management</p></div>
          </div>
          <div className="flex items-center gap-3"><span className="hidden rounded-full border border-[#dce8d9] bg-[#eef5eb] px-3 py-1.5 text-[11px] font-bold text-[#47714c] sm:inline-flex dark:border-[#426849] dark:bg-[#243c29] dark:text-[#c1e0c4]">Kitchen team · {roleLabel}</span><button className="relative rounded-xl border border-[#eaded4] bg-white/70 p-2.5 text-[#6c5d54] dark:border-white/10 dark:bg-white/5 dark:text-white" aria-label="Notifications"><Bell size={18}/></button></div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-7 sm:py-9">{children}</main>
        <footer className="px-7 pb-7 text-center text-[11px] text-[#9a897f]">FoodOrderSystem Kitchen · Kitchen operations workspace</footer>
      </div>
    </div>
  );
}
