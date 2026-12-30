import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerNotificationPreferencesPage } from "@/components/customer/customer-settings";
export const metadata: Metadata = { title: "Notification preferences", robots: { index: false, follow: false } };
export default function NotificationSettingsPage() {
  return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-8 sm:px-6"><CustomerNotificationPreferencesPage /></main></PublicLayout>;
}
