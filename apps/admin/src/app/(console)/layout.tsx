import { redirect } from "next/navigation";
import { isDemoModeEnabled } from "@skym/catalogue";
import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const demoMode = isDemoModeEnabled();
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/login");
  }

  return (
    <AdminShell
      adminName={admin.name || "SKYM Admin"}
      adminEmail={admin.email || ""}
      demoMode={demoMode}
    >
      {children}
    </AdminShell>
  );
}
