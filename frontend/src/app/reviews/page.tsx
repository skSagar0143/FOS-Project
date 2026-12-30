import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout";
import { CustomerReviewsPage } from "@/components/customer/customer-reviews";
export const metadata: Metadata={title:"My reviews",robots:{index:false,follow:false}};
export default function ReviewsPage(){return <PublicLayout><main className="mx-auto min-h-[70vh] max-w-5xl px-4 py-8 sm:px-6"><CustomerReviewsPage/></main></PublicLayout>;}