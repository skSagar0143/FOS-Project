import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerMessagesPage } from "@/components/customer/customer-activity";
export const metadata: Metadata={title:"Messages",robots:{index:false,follow:false}};
export default function MessagesPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-8 sm:px-6"><CustomerMessagesPage/></main></PublicLayout>;}