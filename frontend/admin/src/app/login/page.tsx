import React from "react";
import { getServerApi } from "@/lib/api";
import { STATIC_DEMO_ADMINS } from "@/lib/formatters";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const api = await getServerApi();
  const meta = await api.get("/api/v1/public/meta").catch(() => null);
  const demoMode = meta?.demoMode ?? false;
  const callbackUrl =
    typeof sp.callbackUrl === "string" && sp.callbackUrl.startsWith("/")
      ? sp.callbackUrl.replace(/^\/admin/, "") || "/"
      : "/";

  return (
    <AdminLoginClient
      callbackUrl={callbackUrl}
      demoMode={demoMode}
      demoAdmins={demoMode ? [...STATIC_DEMO_ADMINS] : []}
    />
  );
}
