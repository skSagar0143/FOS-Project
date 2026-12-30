import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicLayout } from "@/components/layout";
import { CustomerMessagesPage } from "@/components/customer/customer-activity";

export const metadata: Metadata = { title: "Messages", robots: { index: false, follow: false } };

export default async function MessagesPage() {
  await connection();
  return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-8 sm:px-6"><CustomerMessagesPage /></main></PublicLayout>;
}
