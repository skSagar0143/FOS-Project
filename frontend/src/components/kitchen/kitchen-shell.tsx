"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity, ChefHat, ChevronDown, ChevronLeft, ClipboardList, LayoutDashboard, CreditCard,
  LogOut, Menu, MessageSquare, Settings, ShoppingBasket, Star, Truck,
  Users, Wallet, X, LoaderCircle, Tags, Utensils, UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import {
  useSettingsStore,
  type NavigationLayout,
} from "@/stores/settings-store";
import { useToast } from "@/providers/toast-provider";
import { KitchenNotifications } from "@/components/kitchen/kitchen-notifications";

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
  { label: "Payment gateway", href: "/kitchen/payment-gateway", icon: CreditCard },
];

export function KitchenShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const user = useAuthStore((state) => state.user);
  const ownerOnlyPaths = ["/kitchen/menu", "/kitchen/categories", "/kitchen/staff"];
  const staffAllowedPaths = ["/kitchen", "/kitchen/orders", "/kitchen/inventory"];
  const visibleNavigation = navigation.filter(({ href }) => {
    if (user?.role === "KITCHEN_STAFF") return staffAllowedPaths.includes(href);
    return !ownerOnlyPaths.includes(href) || user?.role === "KITCHEN_OWNER";
  });
  const clearSession = useAuthStore((state) => state.clearSession);
  const sidebarExpanded = useSettingsStore((state) => state.sidebarExpanded);
  const setSidebarExpanded = useSettingsStore((state) => state.setSidebarExpanded);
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
  const sidebarCollapsed = !sidebarExpanded;
  const navigationLayout = useSettingsStore((state) => state.navigationLayout);

  const isActive = (href: string) => href === "/kitchen" ? pathname === href : pathname.startsWith(href);

  const sidebar = (
    <aside className={cn(
      "flex h-full flex-col border-r border-[var(--color-glass-border)] bg-[var(--color-surface-nav)] px-3 py-5 text-[var(--color-text-primary)] shadow-xl backdrop-blur-2xl",
      sidebarCollapsed ? "w-[88px]" : "w-[264px]",
    )}>
      <div className={cn("mb-8 flex items-center", sidebarCollapsed ? "justify-center" : "justify-between px-2")}>
        <Link href="/kitchen" className="flex min-w-0 items-center gap-3" onClick={() => setMobileOpen(false)}>
          <span className={cn("flex shrink-0 items-center justify-center rounded-2xl bg-[var(--color-accent)] text-[#071018] shadow-lg", sidebarCollapsed ? "size-9" : "size-11")}><ChefHat size={22}/></span>
          {!sidebarCollapsed && <span className="min-w-0"><span className="block truncate text-sm font-extrabold tracking-tight">FoodOrderSystem</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-tertiary)]">Kitchen workspace</span></span>}
        </Link>
        <button onClick={() => setSidebarExpanded(!sidebarExpanded)} className={cn("rounded-lg text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-active)]", sidebarCollapsed ? "p-1.5" : "p-2")} aria-label={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"} title={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}>{sidebarExpanded ? <ChevronLeft size={17}/> : <Menu size={17}/>}</button>
      </div>
      {!sidebarCollapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-tertiary)]">Manage kitchen</p>}
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Kitchen navigation">
        {visibleNavigation.map(({label,href,icon:Icon}) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={sidebarCollapsed ? label : undefined}
          className={cn("group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
            isActive(href) ? "bg-[var(--color-accent)]/15 text-[var(--color-accent)] shadow-sm" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-active)] hover:text-[var(--color-text-primary)]",
            sidebarCollapsed && "justify-center px-2")}>
          <Icon size={18} strokeWidth={isActive(href) ? 2.4 : 1.9}/>{!sidebarCollapsed && <span>{label}</span>}{isActive(href) && !sidebarCollapsed && <span className="ml-auto size-1.5 rounded-full bg-[var(--color-accent)]"/>}
        </Link>)}
        <div className="my-5 border-t border-[var(--color-glass-border)]"/>
        {!sidebarCollapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-tertiary)]">Configuration</p>}
        {(user?.role === "KITCHEN_OWNER" ? settingsNavigation : []).map(({label,href,icon:Icon}) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={sidebarCollapsed ? label : undefined}
          className={cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
            isActive(href) ? "bg-[var(--color-accent)]/15 text-[var(--color-accent)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-active)]",
            sidebarCollapsed && "justify-center px-2")}><Icon size={18}/>{!sidebarCollapsed && <span>{label}</span>}</Link>)}
      </nav>
      {!sidebarCollapsed && <div className="mt-5 rounded-2xl border border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] p-3"><p className="text-xs font-bold">{displayName}</p><p className="mt-1 text-[10px] capitalize text-[var(--color-text-tertiary)]">{roleLabel}</p><p className="mt-2 text-[10px] text-[var(--color-text-tertiary)]">Account actions are in the top-right profile menu.</p></div>}
    </aside>
  );

  return (
    <div className="min-h-screen text-foreground">
      {navigationLayout === "sidebar" && <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">{sidebar}</div>}
      {mobileOpen && <div className="fixed inset-0 z-50"><button className="absolute inset-0 bg-black/50 backdrop-blur-sm" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/><div className="relative h-full w-[min(86vw,300px)]">{sidebar}<button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-[var(--color-text-tertiary)]" aria-label="Close menu"><X size={18}/></button></div></div>}
      <div className={cn("min-h-screen transition-[padding] duration-200",navigationLayout === "sidebar" ? (sidebarCollapsed ? "lg:pl-[88px]" : "lg:pl-[264px]") : "")}>
        <header className="glass-topbar sticky top-0 z-40 flex min-h-[76px] items-center justify-between gap-3 border-b px-4 py-3 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className={cn("rounded-xl border border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] p-2.5 text-[var(--color-text-secondary)]", navigationLayout === "drawer" ? "inline-flex" : "lg:hidden") } aria-label="Open navigation"><Menu size={19}/></button>
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-tertiary)]">Kitchen workspace</p><p className="truncate text-sm font-bold text-[var(--color-text-primary)]">Operations & management</p></div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full border border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] px-3 py-1.5 text-[10px] font-bold capitalize text-[var(--color-text-secondary)] xl:inline-flex">{roleLabel}</span>
            <KitchenNotifications/>
            
            <div className="relative">
              <button onClick={() => {setProfileOpen(!profileOpen);setSettingsOpen(false);}} aria-label="User account menu" aria-expanded={profileOpen} className={cn("flex items-center gap-2 rounded-xl border p-1.5 pr-2.5 transition",profileOpen ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10" : "border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-active)]")}>
                <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 text-xs font-extrabold text-[var(--color-accent)]">{initials}</span><ChevronDown size={14} className="text-[var(--color-text-tertiary)]"/>
              </button>
              {profileOpen && <div className="fixed inset-0 z-[80] bg-black/30 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileOpen(false); }}><div role="dialog" aria-modal="true" aria-label="User account menu" className="glass-overlay absolute right-3 top-[84px] w-64 overflow-hidden rounded-2xl sm:right-6">
                <div className="border-b border-[var(--color-glass-border)] p-4"><p className="truncate text-sm font-bold text-[var(--color-text-primary)]">{displayName}</p><p className="mt-1 truncate text-[11px] text-[var(--color-text-tertiary)]">{user?.email || user?.phone || "Kitchen account"}</p><span className="mt-2 inline-flex rounded-full bg-[var(--color-accent)]/15 px-2 py-1 text-[9px] font-bold capitalize text-[var(--color-accent)]">{roleLabel}</span></div>
                <div className="p-2">{user?.role === "KITCHEN_OWNER" && <Link href="/kitchen/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-active)]"><UserRound size={15}/>Account profile</Link>}<button onClick={handleLogout} disabled={loggingOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500/10 disabled:opacity-60">{loggingOut ? <LoaderCircle size={15} className="animate-spin"/> : <LogOut size={15}/>}{loggingOut ? "Signing out..." : "Sign out"}</button></div>
              </div></div>}
            </div>
          </div>
        </header>
        {navigationLayout === "top" && <nav aria-label="Kitchen top navigation" className="glass-nav hidden overflow-x-auto border-b px-4 py-2 lg:flex lg:items-center lg:gap-1 xl:px-7">{[...visibleNavigation,...(user?.role === "KITCHEN_OWNER" ? settingsNavigation : [])].map(({label,href,icon:Icon}) => <Link key={href} href={href} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition",isActive(href) ? "bg-[var(--color-accent)]/15 text-[var(--color-accent)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-active)]")}><Icon size={15}/>{label}</Link>)}</nav>}
        <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9">{children}</main>
        <footer className="px-7 pb-7 text-center text-[11px] text-[var(--color-text-tertiary)]">FoodOrderSystem Kitchen · Kitchen operations workspace</footer>
      </div>
    </div>
  );
}
