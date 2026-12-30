import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerOrdersPage } from "@/components/customer/customer-shopping";
export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };
export default function OrdersPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><CustomerOrdersPage/></main></PublicLayout>;}