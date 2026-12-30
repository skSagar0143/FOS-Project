import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerOrderDetailPage } from "@/components/customer/customer-shopping";
import { CustomerOrderChat } from "@/components/customer/customer-activity";
export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };
export default function OrderDetailPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8"><CustomerOrderDetailPage/><CustomerOrderChat/></main></PublicLayout>;}