import type { Metadata } from "next";
import { AuthShell, RegisterForm } from "@/components/auth";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

export default function RegisterPage() {
  return <AuthShell eyebrow="Join FoodOrderSystem" title="Create your account" description="A few details are all we need to get your food journey started."><RegisterForm /></AuthShell>;
}
