import Link from "next/link";
import {
  ArrowRight,
  ChefHat,
  Clock3,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { PublicLayout } from "@/components/layout";

const highlights = [
  {
    icon: ChefHat,
    title: "Discover local kitchens",
    description: "Explore menus from independent kitchens around you.",
  },
  {
    icon: Clock3,
    title: "Order with confidence",
    description: "Follow your order from confirmation to delivery.",
  },
  {
    icon: ShieldCheck,
    title: "A simple checkout",
    description: "A clear, convenient way to place your next meal order.",
  },
];

export default function Home() {
  return (
    <PublicLayout>
      <main className="relative isolate flex min-h-[calc(100vh-13rem)] flex-col overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-32 -top-40 h-96 w-96 rounded-full bg-[#f05a43]/15 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-[#54845b]/15 blur-3xl" />
        </div>

        <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/85 px-4 py-2 text-sm font-semibold text-primary shadow-sm backdrop-blur-xl">
              <Sparkles className="size-4" />
              Good food. Local kitchens. Easy ordering.
            </div>

            <h1 className="text-5xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              Your next favourite meal is{" "}
              <span className="text-primary">closer than you think.</span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-muted-foreground">
              Discover independent cloud kitchens, explore menus, and get
              delicious meals delivered to your door with FoodOrderSystem.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/kitchens"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-bold text-primary-foreground shadow-xl shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-95"
              >
                Explore kitchens <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-7 py-3.5 font-semibold text-foreground backdrop-blur-xl transition hover:bg-card"
              >
                Create an account
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="size-4 text-secondary" />
              Find food from kitchens serving your area
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="glass-card relative overflow-hidden p-5 sm:p-7">
              <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-[#f4b942]/20 blur-3xl" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Made for your cravings</p>
                  <h2 className="mt-1 text-2xl font-bold text-foreground">A better way to order</h2>
                </div>
                <span className="rounded-2xl bg-[#f4b942]/25 p-3 text-[#80520b] dark:text-[#ffd77d]">
                  <ChefHat className="size-6" />
                </span>
              </div>

              <div className="mt-7 grid gap-3">
                {highlights.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-4 rounded-2xl border border-border/80 bg-card/90 p-4 backdrop-blur-xl"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <h3 className="font-bold text-foreground">{item.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                      <span className="ml-auto text-xs font-bold text-muted-foreground">
                        0{index + 1}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 text-center text-xs font-medium text-muted-foreground">
                Fresh experiences from kitchens in your neighbourhood.
              </p>
            </div>
            <div className="absolute -bottom-5 -right-3 -z-10 h-28 w-28 rounded-full bg-secondary/20 blur-2xl" />
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
