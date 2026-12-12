import React from "react";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { STATIC_DEMO_ADMINS, STATIC_DEMO_CUSTOMERS } from "@/lib/formatters";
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
  const api = await getServerApi();
  const [meta, me] = await Promise.all([
    api.get("/api/v1/public/meta"),
    api.get("/api/v1/customer/auth/me").catch(() => null),
  ]);

  const demoMode = meta.demoMode;
  const initialTab = sp.as === "admin" ? "admin" : "customer";
  const callbackUrl =
    typeof sp.callbackUrl === "string" && sp.callbackUrl.startsWith("/")
      ? sp.callbackUrl
      : "/my-enquiries";
  const notice = typeof sp.notice === "string" ? sp.notice : undefined;

  return (
    <LoginClient
      initialTab={initialTab}
      callbackUrl={callbackUrl}
      notice={notice}
      isCustomerSignedIn={Boolean(me?.user?.id && me.user.role === "CUSTOMER")}
      customerEmail={me?.user?.email || undefined}
      demoMode={demoMode}
      demoCustomers={demoMode ? [...STATIC_DEMO_CUSTOMERS] : []}
      demoAdmins={demoMode ? [...STATIC_DEMO_ADMINS] : []}
    />
  );
}
