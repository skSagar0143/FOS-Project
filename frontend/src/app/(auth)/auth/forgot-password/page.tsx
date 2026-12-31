import type { Metadata } from "next";
import { connection } from "next/server";
import { AuthShell, ForgotPasswordForm } from "@/components/auth";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage() {
  await connection();
  return <AuthShell eyebrow="Account recovery" title="Forgot your password?" description="Enter the email address or mobile number linked to your account. We'll help you get back in."><ForgotPasswordForm /></AuthShell>;
}
