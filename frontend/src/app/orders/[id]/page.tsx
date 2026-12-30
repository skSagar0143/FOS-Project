import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerOrderDetailPage } from "@/components/customer/customer-shopping";
export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };
export default function OrderDetailPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><CustomerOrderDetailPage/></main></PublicLayout>;}