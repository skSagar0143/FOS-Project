import type { Metadata } from "next";
import { AuthShell, LoginForm } from "@/components/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return <AuthShell eyebrow="Welcome back" title="Sign in to your account" description="Pick up where you left off. Your next favourite meal is just a few clicks away."><LoginForm /></AuthShell>;
}
