"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";
interface ToastItem { id: number; type: ToastType; title: string; message?: string; }
interface ToastContextValue { toast: (type: ToastType, title: string, message?: string) => void; }
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const toast = useCallback((type: ToastType, title: string, message?: string) => {
    const id = ++nextId.current;
    setItems((current) => [...current, { id, type, title, message }].slice(-4));
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4500);
  }, []);
  const dismiss = (id: number) => setItems((current) => current.filter((item) => item.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div aria-live="polite" aria-relevant="additions" className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-3 sm:right-6 sm:top-6">
        {items.map((item) => {
          const Icon = item.type === "success" ? CheckCircle2 : item.type === "error" ? CircleAlert : Info;
          const tone = item.type === "success" ? "border-emerald-500/30 bg-emerald-950 text-emerald-50" : item.type === "error" ? "border-red-500/35 bg-red-950 text-red-50" : "border-sky-500/30 bg-slate-900 text-slate-50";
          return (
            <div key={item.id} role={item.type === "error" ? "alert" : "status"} className={"pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl shadow-black/20 backdrop-blur-xl " + tone}>
              <Icon className="mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{item.title}</p>
                {item.message && <p className="mt-1 text-xs leading-5 opacity-85">{item.message}</p>}
              </div>
              <button type="button" onClick={() => dismiss(item.id)} className="rounded-lg p-1 opacity-75 transition hover:bg-white/10 hover:opacity-100" aria-label="Dismiss notification"><X className="size-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
