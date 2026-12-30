import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerCartPage } from "@/components/customer/customer-shopping";
export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: false } };
export default function CartPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><CustomerCartPage/></main></PublicLayout>;}