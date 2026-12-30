import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";
import { PublicLayout } from "@/components/layout";

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <PublicLayout>
      <main className="mx-auto min-h-[70vh] w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <AccountSettings />
      </main>
    </PublicLayout>
  );
}
