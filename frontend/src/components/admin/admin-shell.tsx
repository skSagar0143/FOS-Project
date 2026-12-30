"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity, Bell, ChevronDown, ChevronLeft, CreditCard,
  LayoutDashboard, LogOut, Menu, MessageSquare, Package, Settings, ShieldCheck,
  Store, Truck, Users, X, LoaderCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import { useToast } from "@/providers/toast-provider";

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Orders", href: "/admin/orders", icon: Package },
  { label: "Kitchens", href: "/admin/kitchens", icon: Store },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Delivery", href: "/admin/delivery", icon: Truck },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Refunds", href: "/admin/refunds", icon: CreditCard },
  { label: "Reports", href: "/admin/reports", icon: Activity },
  { label: "Security events", href: "/admin/security-events", icon: Activity },
  { label: "Support", href: "/admin/support", icon: MessageSquare },
];

const utilityNavigation = [
  { label: "Platform settings", href: "/admin/platform-settings", icon: Settings },
  { label: "Audit logs", href: "/admin/settings", icon: Activity },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { toast } = useToast();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const refreshToken = getStoredRefreshToken();

    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken });
      }
      toast("success", "Signed out", "Your session has been securely closed.");
    } catch {
      toast("info", "Signed out locally", "The server could not confirm token revocation. Please sign in again.");
    } finally {
      clearSession();
      router.replace("/auth/login");
      router.refresh();
    }
  };

  const displayName = user?.fullName?.trim() || "Administrator";
  const initials = displayName
    .split(/\\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "AD";
  const roleLabel = user?.role?.replaceAll("_", " ").toLowerCase() || "super administrator";

  const sidebar = (
    <aside className={cn(
      "flex h-full flex-col border-r border-black/5 bg-[#fffaf5]/95 px-3 py-5 text-[#292524] shadow-xl shadow-[#50301f]/5 backdrop-blur-2xl dark:border-white/10 dark:bg-[#211d1a]/95 dark:text-[#faf7f2]",
      collapsed ? "w-[88px]" : "w-[264px]",
    )}>
      <div className={cn("mb-8 flex items-center", collapsed ? "justify-center" : "justify-between px-2")}>
        <Link href="/admin" className="flex min-w-0 items-center gap-3" onClick={() => setMobileOpen(false)}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#f05a43] text-white shadow-lg shadow-[#f05a43]/25">
            <ShieldCheck size={22} />
          </span>
          {!collapsed && <span className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight">FoodOrderSystem</span>
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#9a8173]">Control center</span>
          </span>}
        </Link>
        {!collapsed && <button onClick={() => setCollapsed(true)} className="hidden rounded-lg p-2 text-[#8a786d] hover:bg-[#f3e8df] lg:block dark:hover:bg-white/10" aria-label="Collapse sidebar"><ChevronLeft size={17} /></button>}
      </div>

      {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18c80]">Workspace</p>}
      <nav className="flex-1 space-y-1" aria-label="Admin navigation">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined}
            className={cn("group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
              active ? "bg-[#fce4dc] text-[#b83c2b] shadow-sm dark:bg-[#542d25] dark:text-[#ff9a87]" : "text-[#65574f] hover:bg-[#f5eee8] hover:text-[#292524] dark:text-[#c4b8ae] dark:hover:bg-white/8 dark:hover:text-white",
              collapsed && "justify-center px-2",
            )}>
            <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
            {!collapsed && <span>{label}</span>}
            {active && !collapsed && <span className="ml-auto size-1.5 rounded-full bg-[#f05a43]" />}
          </Link>;
        })}
        <div className="my-5 border-t border-[#eaded4] dark:border-white/10" />
        {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18c80]">Configuration</p>}
        {utilityNavigation.map(({ label, href, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
              active ? "bg-[#fce4dc] text-[#b83c2b] dark:bg-[#542d25] dark:text-[#ff9a87]" : "text-[#65574f] hover:bg-[#f5eee8] dark:text-[#c4b8ae] dark:hover:bg-white/8",
              collapsed && "justify-center px-2",
            )}>
            <Icon size={18} />{!collapsed && <span>{label}</span>}
          </Link>;
        })}
      </nav>

      {!collapsed && <div className="mt-5 rounded-2xl border border-[#eaded4] bg-white/70 p-3 dark:border-white/10 dark:bg-white/5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e4eee2] text-xs font-extrabold text-[#416d47] dark:bg-[#2d4932] dark:text-[#b7dfbd]">{initials}</span>
          <span className="min-w-0"><span className="block truncate text-xs font-bold">{displayName}</span><span className="block text-[10px] capitalize text-[#88776d]">{roleLabel}</span></span>
        </div>
        <p className="mt-2 text-[10px] text-[#88776d]">Account actions are in the top-right profile menu.</p>
      </div>}
      {collapsed && <button onClick={() => setCollapsed(false)} className="mt-3 rounded-xl p-3 text-[#8a786d] hover:bg-[#f3e8df] dark:hover:bg-white/10" aria-label="Expand sidebar"><Menu size={18} /></button>}
    </aside>
  );

  return (
    <div className="min-h-screen text-foreground">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">{sidebar}</div>
      {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden">
        <button className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
        <div className="relative h-full w-[min(86vw,300px)]">{sidebar}<button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-[#8a786d] lg:hidden" aria-label="Close menu"><X size={18} /></button></div>
      </div>}
      <div className={cn("min-h-screen transition-[padding] duration-200", collapsed ? "lg:pl-[88px]" : "lg:pl-[264px]")}>
        <header className="sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center justify-between gap-2 border-b border-white/70 bg-[#fffaf5]/80 px-3 py-3 backdrop-blur-2xl dark:border-white/10 dark:bg-[#171412]/80 sm:min-h-[76px] sm:px-5 lg:px-7">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl border border-[#eaded4] bg-white/70 p-2.5 text-[#5d4e45] lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-white" aria-label="Open navigation"><Menu size={19} /></button>
            <div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#a18c80] sm:text-[10px] sm:tracking-[0.2em]">Admin workspace</p><p className="truncate text-xs font-bold text-[#292524] dark:text-[#faf7f2] sm:text-sm">Platform operations</p></div>
            <nav aria-label="Admin top navigation" className="ml-1 flex max-w-[min(58vw,460px)] items-center gap-1 overflow-x-auto py-1 sm:ml-3 sm:max-w-none">
              <Link
                href="/admin"
                aria-current={pathname === "/admin" ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition-colors sm:gap-2 sm:px-3 sm:text-xs",
                  pathname === "/admin"
                    ? "bg-[#fce4dc] text-[#b83c2b] dark:bg-[#542d25] dark:text-[#ff9a87]"
                    : "text-[#65574f] hover:bg-[#f5eee8] dark:text-[#c4b8ae] dark:hover:bg-white/10",
                )}
              >
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
              <Link
                href="/admin/kitchen-dashboard"
                aria-current={pathname === "/admin/kitchen-dashboard" ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition-colors sm:gap-2 sm:px-3 sm:text-xs",
                  pathname === "/admin/kitchen-dashboard"
                    ? "bg-[#fce4dc] text-[#b83c2b] dark:bg-[#542d25] dark:text-[#ff9a87]"
                    : "text-[#65574f] hover:bg-[#f5eee8] dark:text-[#c4b8ae] dark:hover:bg-white/10",
                )}
              >
                <Store size={15} />
                Kitchen Dashboard
              </Link>
            </nav>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden rounded-full border border-[#dce8d9] bg-[#eef5eb] px-3 py-1.5 text-[11px] font-bold text-[#47714c] sm:inline-flex dark:border-[#426849] dark:bg-[#243c29] dark:text-[#c1e0c4]"><span className="mr-2 mt-1 size-1.5 rounded-full bg-[#54845b]" />Platform status: healthy</span>
            <button className="relative rounded-xl border border-[#eaded4] bg-white/70 p-2.5 text-[#6c5d54] hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white" aria-label="Notifications"><Bell size={18} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#f05a43]" /></button>
            <Link href="/admin/platform-settings" aria-label="Platform settings" title="Platform settings" className="rounded-xl border border-[#eaded4] bg-white/70 p-2.5 text-[#6c5d54] hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white"><Settings size={18}/></Link>
            <div className="relative">
              <button onClick={() => setProfileOpen(!profileOpen)} aria-label="User account menu" aria-expanded={profileOpen} className={cn("flex items-center gap-2 rounded-xl border p-1.5 pr-2.5 transition",profileOpen ? "border-[#f05a43] bg-[#fce4dc] dark:bg-[#542d25]" : "border-[#eaded4] bg-white/70 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10")}>
                <span className="flex size-8 items-center justify-center rounded-lg bg-[#e4eee2] text-xs font-extrabold text-[#416d47] dark:bg-[#2d4932] dark:text-[#b7dfbd]">{initials}</span><ChevronDown size={14} className="text-[#88776d]"/>
              </button>
              {profileOpen && <div className="fixed inset-0 z-[80] bg-black/30 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileOpen(false); }}>
                <div role="dialog" aria-modal="true" aria-label="User account menu" className="absolute right-3 top-[84px] w-64 overflow-hidden rounded-2xl border border-[#eaded4] bg-[#fffaf5]/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#211d1a]/95 sm:right-6">
                  <div className="border-b border-[#eaded4] p-4 dark:border-white/10"><p className="truncate text-sm font-bold text-[#292524] dark:text-[#faf7f2]">{displayName}</p><p className="mt-1 truncate text-[11px] text-[#88776d] dark:text-[#b9aaa0]">{user?.email || user?.phone || "Administrator account"}</p><span className="mt-2 inline-flex rounded-full bg-[#f05a43]/10 px-2 py-1 text-[9px] font-bold capitalize text-[#b83c2b] dark:text-[#ff9a87]">{roleLabel}</span></div>
                  <div className="p-2"><Link href="/admin/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#65574f] hover:bg-[#f5eee8] dark:text-[#e7ded7] dark:hover:bg-white/10"><Settings size={15}/>Audit logs</Link><button onClick={handleLogout} disabled={loggingOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500/10 disabled:opacity-60">{loggingOut ? <LoaderCircle size={15} className="animate-spin"/> : <LogOut size={15}/>}{loggingOut ? "Signing out..." : "Sign out"}</button></div>
                </div>
              </div>}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9">{children}</main>
        <footer className="px-3 pb-6 text-center text-[10px] text-[#9a897f] sm:px-7 sm:text-[11px]">FoodOrderSystem Admin · Internal platform workspace</footer>
      </div>
    </div>
  );
}
