import type { Metadata } from "next";
import { AuthShell, ResetPasswordForm } from "@/components/auth";

export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return <AuthShell eyebrow="Secure your account" title="Set a new password" description="Enter the OTP sent to your registered email or mobile number, then choose a new password."><ResetPasswordForm /></AuthShell>;
}
