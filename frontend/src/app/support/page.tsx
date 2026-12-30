import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerSupportPage } from "@/components/customer/customer-support";
export const metadata: Metadata = { title: "Customer support", robots: { index: false, follow: false } };
export default function SupportPage() {
  return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-5xl px-4 py-8 sm:px-6"><CustomerSupportPage /></main></PublicLayout>;
}
