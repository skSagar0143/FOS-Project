import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerPaymentsPage } from "@/components/customer/customer-settings";
export const metadata: Metadata = { title: "Payment history", robots: { index: false, follow: false } };
export default function PaymentsPage() {
  return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-5xl px-4 py-8 sm:px-6"><CustomerPaymentsPage /></main></PublicLayout>;
}
