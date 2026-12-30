import { notFound } from "next/navigation";
import { AdminWorkspace } from "@/components/admin/admin-workspace";

const sections = ["orders", "kitchens", "customers", "users", "delivery", "payments", "refunds", "reports", "security-events", "support", "settings", "platform-settings"];

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <AdminWorkspace section={section} />;
}
