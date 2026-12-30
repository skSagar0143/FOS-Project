import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerNotificationsPage } from "@/components/customer/customer-activity";
export const metadata: Metadata={title:"Notifications",robots:{index:false,follow:false}};
export default function NotificationsPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-8 sm:px-6"><CustomerNotificationsPage/></main></PublicLayout>;}