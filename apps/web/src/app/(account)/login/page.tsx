import React from "react";
import type { Metadata } from "next";
import { DEMO_ACCOUNTS, isDemoModeEnabled } from "@skym/catalogue";
import { auth } from "@/lib/auth";
import { LoginClient } from "@/components/account/LoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const demoMode = isDemoModeEnabled();
  const session = await auth();

  const initialTab = sp.as === "admin" ? "admin" : "customer";
  const callbackUrl =
    typeof sp.callbackUrl === "string" && sp.callbackUrl.startsWith("/")
      ? sp.callbackUrl
      : "/my-enquiries";
  const notice = typeof sp.notice === "string" ? sp.notice : undefined;

  const demoCustomers = demoMode
    ? DEMO_ACCOUNTS.filter((a) => a.role === "CUSTOMER")
    : [];
  const demoAdmins = demoMode
    ? DEMO_ACCOUNTS.filter((a) => a.role === "ADMIN")
    : [];

  return (
    <LoginClient
      initialTab={initialTab}
      callbackUrl={callbackUrl}
      notice={notice}
      isCustomerSignedIn={Boolean(session?.user?.id && session.user.role === "CUSTOMER")}
      customerEmail={session?.user?.email || undefined}
      demoMode={demoMode}
      demoCustomers={demoCustomers}
      demoAdmins={demoAdmins}
    />
  );
}
