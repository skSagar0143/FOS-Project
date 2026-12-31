import { notFound } from "next/navigation";
import { KitchenSection } from "@/components/kitchen/kitchen-section";

const sections = [
  "orders", "menu", "categories", "inventory", "delivery", "customers",
  "reviews", "earnings", "staff", "messages", "reports", "profile", "settings", "payment-gateway",
];

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

export default async function KitchenSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <KitchenSection section={section} />;
}
