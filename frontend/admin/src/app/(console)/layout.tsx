import { redirect } from "next/navigation";
import { getServerApi } from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const api = await getServerApi();
  const [me, meta] = await Promise.all([
    api.get("/api/v1/admin/auth/me").catch(() => null),
    api.get("/api/v1/public/meta").catch(() => null),
  ]);

  if (!me?.user?.id || me.user.role !== "ADMIN") {
    redirect("/login");
  }

  return (
    <AdminShell
      adminName={me.user.name || "SKYM Admin"}
      adminEmail={me.user.email || ""}
      demoMode={meta?.demoMode ?? false}
    >
      {children}
    </AdminShell>
  );
}
