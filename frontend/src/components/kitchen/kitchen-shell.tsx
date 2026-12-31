"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import {
  Activity, ChefHat, ChevronDown, ChevronLeft, ClipboardList, LayoutDashboard, CreditCard,
  LogOut, Menu, MessageSquare, Settings, ShoppingBasket, Star, Truck,
  Users, Wallet, X, LoaderCircle, Tags, Utensils, UserRound, Palette, Sun, Moon,
  Monitor, PanelLeft, RotateCcw, Check, SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import {
  useSettingsStore,
  type VisualTheme,
  type BackgroundPreset,
  type NavigationLayout,
} from "@/stores/settings-store";
import { useToast } from "@/providers/toast-provider";
import { RangeInput, SelectInput } from "@/components/form";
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

const themeOptions: { value: VisualTheme; label: string; colors: string[] }[] = [
  { value: "aurora", label: "Aurora", colors: ["#00d4ff", "#ff2d92", "#ffb347"] },
  { value: "cyber", label: "Cyber", colors: ["#a855f7", "#ec4899", "#38bdf8"] },
  { value: "sunset", label: "Sunset", colors: ["#ff8a4c", "#ff5d8f", "#ffb347"] },
  { value: "forest", label: "Forest", colors: ["#10b981", "#14b8a6", "#84cc16"] },
  { value: "scholar", label: "Scholar", colors: ["#6366f1", "#0ea5e9", "#a78bfa"] },
];

const backgroundOptions: { value: BackgroundPreset; label: string; color: string }[] = [
  { value: "peach-vanilla", label: "Peach vanilla", color: "#f3dfd1" },
  { value: "cream-sage", label: "Cream sage", color: "#dce9d9" },
  { value: "blush-ivory", label: "Blush ivory", color: "#f0dce4" },
  { value: "lemon-peach", label: "Lemon peach", color: "#f2e9bf" },
  { value: "sky-lavender", label: "Sky lavender", color: "#dce3f4" },
];

function AppearanceSettings({ onClose }: { onClose: () => void }) {
  const { theme, setTheme } = useTheme();
  const settings = useSettingsStore();
  const [activeTab, setActiveTab] = useState<"appearance" | "navigation">("appearance");
  const sidebarExpanded = settings.sidebarExpanded;
  const navigationLayout = settings.navigationLayout;


  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-2 pt-[82px] backdrop-blur-[3px] sm:justify-end sm:p-6 sm:pt-[92px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div role="dialog" aria-modal="true" aria-label="Workspace settings" className="glass-overlay flex max-h-[calc(100dvh-96px)] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl text-[var(--color-text-primary)]">
      <div className="flex items-center justify-between border-b border-[var(--color-glass-border)] px-4 py-3.5">
        <div className="flex items-center gap-2"><span className="rounded-lg bg-[var(--color-accent)]/15 p-2 text-[var(--color-accent)]"><SlidersHorizontal size={16}/></span><div><p className="text-sm font-bold">Workspace settings</p><p className="text-[10px] text-[var(--color-text-tertiary)]">Personalize your kitchen workspace</p></div></div>
        <button onClick={onClose} aria-label="Close settings" className="rounded-lg p-2 text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-active)]"><X size={16}/></button>
      </div>
      <div className="grid grid-cols-2 gap-1 border-b border-[var(--color-glass-border)] p-2">
        <button onClick={() => setActiveTab("appearance")} className={cn("rounded-lg px-3 py-2 text-xs font-bold",activeTab==="appearance" ? "bg-[var(--color-accent)]/15 text-[var(--color-accent)]" : "text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-active)]")}><Palette size={14} className="mr-2 inline"/>Appearance</button>
        <button onClick={() => setActiveTab("navigation")} className={cn("rounded-lg px-3 py-2 text-xs font-bold",activeTab==="navigation" ? "bg-[var(--color-accent)]/15 text-[var(--color-accent)]" : "text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-active)]")}><PanelLeft size={14} className="mr-2 inline"/>Navigation</button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3 sm:p-4">
        {activeTab === "appearance" ? <>
          <section>
            <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold">Color mode</p><span className="text-[10px] text-[var(--color-text-tertiary)]">Display</span></div>
            <div className="grid grid-cols-3 gap-2">
              {[{value:"light",label:"Light",icon:Sun},{value:"dark",label:"Dark",icon:Moon},{value:"system",label:"System",icon:Monitor}].map(({value,label,icon:Icon}) => <button key={value} onClick={() => setTheme(value)} className={cn("flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-semibold",theme===value ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]" : "border-[var(--color-glass-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-active)]")}><Icon size={17}/>{label}</button>)}
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-bold">Accent theme</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {themeOptions.map((option) => <button key={option.value} onClick={() => settings.setVisualTheme(option.value)} title={option.label} aria-label={option.label} className={cn("relative flex flex-col items-center gap-1.5 rounded-xl border p-2",settings.visualTheme===option.value ? "border-[var(--color-accent)] bg-[var(--color-surface-active)]" : "border-[var(--color-glass-border)] hover:bg-[var(--color-surface-active)]")}><span className="flex size-7 items-center justify-center gap-0.5 rounded-full">{option.colors.map((color) => <i key={color} className="size-2 rounded-full" style={{backgroundColor:color}}/>)}</span><span className="text-[9px] font-semibold text-[var(--color-text-secondary)]">{option.label}</span>{settings.visualTheme===option.value && <Check size={11} className="absolute right-1 top-1 text-[var(--color-accent)]"/>}</button>)}
            </div>
          </section>
          <section>
            <p className="mb-2 text-xs font-bold">Background color</p>
            <div className="grid grid-cols-2 gap-2">
              {backgroundOptions.map((option) => <button key={option.value} onClick={() => settings.setBackgroundPreset(option.value)} className={cn("flex items-center gap-2 rounded-xl border p-2 text-left text-[10px] font-semibold",settings.backgroundPreset===option.value ? "border-[var(--color-accent)] bg-[var(--color-surface-active)]" : "border-[var(--color-glass-border)] hover:bg-[var(--color-surface-active)]")}><span className="size-6 shrink-0 rounded-lg border border-black/10" style={{backgroundColor:option.color}}/><span className="flex-1">{option.label}</span>{settings.backgroundPreset===option.value && <Check size={13} className="text-[var(--color-accent)]"/>}</button>)}
            </div>
          </section>
          <section className="space-y-3">
            <div><div className="mb-1.5 flex justify-between text-xs"><span className="font-bold">Glass transparency</span><span className="text-[var(--color-text-tertiary)]">{settings.glassTransparency}%</span></div><RangeInput aria-label="Glass transparency" min={20} max={95} value={settings.glassTransparency} onChange={(event) => settings.setGlassTransparency(Number(event.target.value))}/></div>
            <div><div className="mb-1.5 flex justify-between text-xs"><span className="font-bold">Glass blur</span><span className="text-[var(--color-text-tertiary)]">{settings.glassBlur}px</span></div><RangeInput aria-label="Glass blur" min={0} max={40} value={settings.glassBlur} onChange={(event) => settings.setGlassBlur(Number(event.target.value))}/></div>
          </section>
          <section className="grid grid-cols-2 gap-3">
            <SelectInput label="Font size" value={settings.fontSize} onChange={(event) => settings.setFontSize(event.target.value as "small"|"medium"|"large")} options={[{value:"small",label:"Small"},{value:"medium",label:"Medium"},{value:"large",label:"Large"}]}/>
            <SelectInput label="Density" value={settings.spacing} onChange={(event) => settings.setSpacing(event.target.value as "compact"|"comfortable")} options={[{value:"compact",label:"Compact"},{value:"comfortable",label:"Comfortable"}]}/>
          </section>
        </> : <section className="space-y-3">
          <div><p className="text-xs font-bold">Navigation layout</p><p className="mt-1 text-[10px] text-[var(--color-text-tertiary)]">Choose how workspace navigation appears. Your choice is saved on this device.</p></div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {([{value:"sidebar",label:"Sidebar",description:"Fixed sidebar on desktop",icon:PanelLeft},{value:"top",label:"Top navigation",description:"Horizontal menu across the top",icon:Menu},{value:"drawer",label:"Mobile drawer",description:"Menu opens from the side",icon:SlidersHorizontal}] as {value:NavigationLayout;label:string;description:string;icon:typeof PanelLeft}[]).map(({value,label,description,icon:Icon}) => <button key={value} type="button" onClick={() => settings.setNavigationLayout(value)} aria-pressed={navigationLayout===value} className={cn("flex items-center gap-3 rounded-xl border p-3 text-left transition sm:flex-col sm:items-start",navigationLayout===value ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10" : "border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-active)]")}><Icon size={18} className="shrink-0 text-[var(--color-accent)]"/><span className="min-w-0"><span className="block text-xs font-bold">{label}</span><span className="mt-0.5 block text-[10px] text-[var(--color-text-tertiary)]">{description}</span></span>{navigationLayout===value && <Check size={15} className="ml-auto text-[var(--color-accent)] sm:ml-0"/>}</button>)}
          </div>
          {navigationLayout === "sidebar" && <button type="button" role="switch" aria-checked={sidebarExpanded} onClick={() => settings.setSidebarExpanded(!sidebarExpanded)} className="flex w-full items-center justify-between rounded-xl border border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] p-3 text-left">
            <span className="flex items-center gap-3"><span className="rounded-lg bg-[var(--color-accent)]/15 p-2 text-[var(--color-accent)]"><PanelLeft size={17}/></span><span><span className="block text-xs font-bold">Expanded sidebar</span><span className="mt-0.5 block text-[10px] text-[var(--color-text-tertiary)]">{sidebarExpanded ? "Sidebar opens with labels visible" : "Sidebar opens in compact icon mode"}</span></span></span>
            <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors",sidebarExpanded ? "bg-[var(--color-accent)]" : "bg-[var(--color-text-muted)]/40")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",sidebarExpanded ? "translate-x-[22px]" : "translate-x-0.5")}/></span>
          </button>}
        </section>}
      </div>
      <div className="flex items-center justify-between border-t border-[var(--color-glass-border)] px-4 py-3">
        <button onClick={settings.resetSettings} className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"><RotateCcw size={12}/>Reset appearance</button>
        <button onClick={onClose} className="rounded-lg bg-[var(--color-accent)] px-3 py-2 text-[10px] font-bold text-[#071018]">Done</button>
      </div>
    </div></div>
  );
}

export function KitchenShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
              <button onClick={() => {setSettingsOpen(!settingsOpen);setProfileOpen(false);}} aria-label="Workspace appearance and navigation settings" aria-expanded={settingsOpen} className={cn("rounded-xl border p-2.5 transition",settingsOpen ? "border-[var(--color-accent)] bg-[var(--color-accent)]/15 text-[var(--color-accent)]" : "border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]")}><SlidersHorizontal size={18}/></button>
              {settingsOpen && <AppearanceSettings onClose={() => setSettingsOpen(false)}/>}
            </div>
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
