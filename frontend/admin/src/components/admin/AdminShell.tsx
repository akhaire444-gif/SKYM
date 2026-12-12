"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { browserApi } from "@/lib/api";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  MessageSquare,
  FileSpreadsheet,
  Users,
  Settings,
  History,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const ADMIN_NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/products", label: "Products", icon: Package },
  { href: "/categories", label: "Categories & Series", icon: FolderTree },
  { href: "/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/quotations", label: "Quotations", icon: FileSpreadsheet },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/audit-log", label: "Audit Log", icon: History },
];

export function AdminShell({
  adminName,
  adminEmail,
  demoMode = false,
  children,
}: {
  adminName: string;
  adminEmail: string;
  demoMode?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    try {
      await browserApi.post("/api/v1/admin/auth/logout");
    } catch {
      // ignore
    }
    window.location.assign("/admin/login");
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-navy text-white">
      <div>
        <div className="border-b border-white/10 px-4 py-4">
          <p className="font-display text-[15px] font-bold tracking-tight">
            SKYM TECH SOLUTIONS
          </p>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-orange">
            Admin Portal
          </p>
        </div>

        <nav aria-label="Admin Navigation" className="space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[42px] items-center gap-2.5 rounded-[4px] px-3 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-orange text-navy-950 font-semibold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 p-3 text-[12px]">
        <div className="px-2">
          <p className="font-medium text-white truncate">{adminName}</p>
          <p className="font-mono text-[11px] text-white/60 truncate">{adminEmail}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          className="flex min-h-[38px] items-center gap-2 rounded-[4px] px-2.5 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>View Public Site</span>
        </a>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex min-h-[38px] w-full items-center gap-2 rounded-[4px] px-2.5 text-left text-white/80 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[240px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Header + Main Workspace */}
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-rule bg-navy px-4 py-3 text-white lg:hidden">
          <div>
            <p className="font-display text-[15px] font-bold">SKYM Admin</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-white/20"
            aria-label="Toggle admin menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen ? (
          <div className="border-b border-rule lg:hidden">{navContent}</div>
        ) : null}

        {demoMode ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-status-warnInk/30 bg-status-warnBg px-4 py-1.5 text-[12px] font-medium text-status-warnInk sm:px-6"
          >
            <span>
              Demo mode active — sample accounts, enquiries &amp; quotations are flagged DEMO for local testing only.
            </span>
            <span className="font-mono text-[11px]">DEMO_MODE=true</span>
          </div>
        ) : null}

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
