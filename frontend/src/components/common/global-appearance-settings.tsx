"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Palette, Sun, Moon, Monitor, PanelLeft, Menu, SlidersHorizontal, X, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { RangeInput, SelectInput } from "@/components/form";
import { useSettingsStore, type VisualTheme, type BackgroundPreset, type NavigationLayout } from "@/stores/settings-store";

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


export function GlobalAppearanceSettings() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open appearance settings" title="Appearance settings" className="fixed bottom-5 right-5 z-[70] flex size-12 items-center justify-center rounded-2xl border border-[var(--color-glass-border)] bg-[var(--color-surface-raised)] text-[var(--color-accent)] shadow-xl backdrop-blur-xl transition hover:scale-105">
        <SlidersHorizontal size={19} />
      </button>
      {open && <AppearanceSettings onClose={() => setOpen(false)} />}
    </>
  );
}
