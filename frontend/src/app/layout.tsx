import type { Metadata } from "next";
import { Geist, Geist_Mono, Figtree } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AppProviders } from "@/providers/app-providers";
import { Snowfall } from "@/components/common/snowfall";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: {
    default: "FoodOrderSystem | Order Fresh Food Online",
    template: "%s | FoodOrderSystem",
  },
  description:
    "Discover local cloud kitchens, explore delicious food, and order fresh meals online with FoodOrderSystem.",
  applicationName: "FoodOrderSystem",
  keywords: [
    "online food ordering",
    "cloud kitchen",
    "food delivery",
    "order food online",
  ],
  openGraph: {
    type: "website",
    siteName: "FoodOrderSystem",
    title: "FoodOrderSystem | Order Fresh Food Online",
    description:
      "Discover local cloud kitchens and order fresh meals online.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        figtree.variable,
        "font-sans",
      )}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
        <Snowfall />
      </body>
    </html>
  );
}
