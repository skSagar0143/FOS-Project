import type { ReactNode } from "react";
import Link from "next/link";
import { ChefHat, ShieldCheck, Sparkles } from "lucide-react";

interface AuthShellProps {
  children: ReactNode;
  title: string;
  description: string;
  eyebrow: string;
}

export function AuthShell({ children, title, description, eyebrow }: AuthShellProps) {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-32 size-[28rem] rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-24 size-[30rem] rounded-full bg-secondary/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 size-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-border/80 bg-card/90 shadow-2xl shadow-stone-900/10 backdrop-blur-2xl lg:min-h-[680px] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#292524] p-10 text-white lg:flex xl:p-14">
          <div aria-hidden="true" className="absolute -right-24 top-20 size-72 rounded-full bg-primary/35 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-24 -left-20 size-72 rounded-full bg-secondary/35 blur-3xl" />
          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3 text-white">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
                <ChefHat className="size-6" />
              </span>
              <span className="text-xl font-extrabold tracking-tight">FoodOrder<span className="text-[#ff9a86]">System</span></span>
            </Link>
          </div>

          <div className="relative max-w-md">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-white/90">
              <Sparkles className="size-3.5 text-[#ffd27a]" /> {eyebrow}
            </span>
            <h2 className="text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
              Good food brings people together.
            </h2>
            <p className="mt-5 text-base leading-7 text-white/75">
              Discover independent kitchens, find your favourites, and enjoy a simpler way to order.
            </p>
            <div className="mt-9 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#b8e0bd]">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">Your account, your choices</p>
                <p className="mt-0.5 text-xs text-white/70">A convenient place for your food journey.</p>
              </div>
            </div>
          </div>

          <p className="relative text-xs font-medium text-white/55">© {new Date().getFullYear()} FoodOrderSystem</p>
        </aside>

        <section className="flex items-center justify-center p-5 sm:p-9 lg:p-12">
          <div className="w-full max-w-md">
            <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-foreground lg:hidden">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white"><ChefHat className="size-5" /></span>
              FoodOrder<span className="text-primary">System</span>
            </Link>
            <div className="mb-7">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{title}</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
