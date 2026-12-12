import React from "react";
import { DEMO_ACCOUNTS, isDemoModeEnabled } from "@skym/catalogue";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const demoMode = isDemoModeEnabled();
  const callbackUrl =
    typeof sp.callbackUrl === "string" && sp.callbackUrl.startsWith("/")
      ? sp.callbackUrl.replace(/^\/admin/, "") || "/"
      : "/";
  const demoAdmins = demoMode
    ? DEMO_ACCOUNTS.filter((a) => a.role === "ADMIN")
    : [];

  return (
    <AdminLoginClient
      callbackUrl={callbackUrl}
      demoMode={demoMode}
      demoAdmins={demoAdmins}
    />
  );
}
