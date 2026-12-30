import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicLayout } from "@/components/layout";
import { CustomerCheckoutFlow } from "@/components/customer/customer-checkout-flow";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  await connection();
  return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><CustomerCheckoutFlow /></main></PublicLayout>;
}
