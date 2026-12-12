"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import type { DemoAccountDescriptor } from "@skym/catalogue";

interface LoginClientProps {
  initialTab: "customer" | "admin";
  callbackUrl: string;
  notice?: string;
  isCustomerSignedIn: boolean;
  customerEmail?: string;
  demoMode: boolean;
  demoCustomers: DemoAccountDescriptor[];
  demoAdmins: DemoAccountDescriptor[];
}

export function LoginClient({
  initialTab,
  callbackUrl,
  notice,
  isCustomerSignedIn,
  customerEmail,
  demoMode,
  demoCustomers,
  demoAdmins,
}: LoginClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"customer" | "admin">(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showTotp, setShowTotp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoOpen, setDemoOpen] = useState(true);
  const [adminSessionUser, setAdminSessionUser] = useState<{
    name?: string | null;
    email?: string | null;
  } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Same-origin check against /admin/api/auth/session (the browser automatically scopes skym_admin_session to /admin/*)
  useEffect(() => {
    let cancelled = false;
    fetch("/admin/api/auth/session", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user?.role === "ADMIN") {
          setAdminSessionUser(data.user);
        }
      })
      .catch(() => {
        // ignore if unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function switchTab(nextTab: "customer" | "admin") {
    setActiveTab(nextTab);
    setError(null);
    setShowTotp(false);
    setTotpCode("");
    setEmail("");
    setPassword("");
    const params = new URLSearchParams();
    params.set("as", nextTab);
    if (nextTab === "customer" && callbackUrl && callbackUrl !== "/my-enquiries") {
      params.set("callbackUrl", callbackUrl);
    }
    router.replace(`/login?${params.toString()}`, { scroll: false });
  }

  async function handleCustomerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError(
          "Invalid email or password. After 5 failed attempts, sign-in is locked for 15 minutes."
        );
        return;
      }
      router.push(callbackUrl.startsWith("/") && !callbackUrl.startsWith("/admin") ? callbackUrl : "/my-enquiries");
      router.refresh();
    } catch {
      setError("Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const csrfRes = await fetch("/admin/api/auth/csrf", { credentials: "same-origin" });
      if (!csrfRes.ok) {
        setError("Unable to reach admin authentication service.");
        return;
      }
      const { csrfToken } = (await csrfRes.json()) as { csrfToken?: string };
      if (!csrfToken) {
        setError("Unable to initialize secure sign-in token.");
        return;
      }

      const body = new URLSearchParams({
        csrfToken,
        email,
        password,
        callbackUrl: "/admin",
      });
      if (showTotp && totpCode.trim()) {
        body.set("totpCode", totpCode.trim());
      }

      const authRes = await fetch("/admin/api/auth/callback/credentials", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "X-Auth-Return-Redirect": "1",
        },
        body: body.toString(),
      });

      const payload = (await authRes.json().catch(() => null)) as { url?: string } | null;
      const targetUrl = payload?.url ? new URL(payload.url, window.location.origin) : null;
      const authError = targetUrl?.searchParams.get("error");
      const authCode = targetUrl?.searchParams.get("code");

      if (authCode === "2FA_REQUIRED") {
        setShowTotp(true);
        setError("Enter the 6-digit authenticator code configured on your admin account.");
        return;
      }

      if (!authRes.ok || authError) {
        setError(
          "Invalid email or password. After 5 failed attempts, sign-in is locked for 15 minutes."
        );
        return;
      }

      window.location.assign("/admin");
    } catch {
      setError("Admin sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const demoRows = activeTab === "customer" ? demoCustomers : demoAdmins;

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-5">
      {adminSessionUser ? (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-navy bg-white px-4 py-3 text-[13px] text-navy"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-navy" strokeWidth={1.75} />
            <span>
              You are signed in to Admin
              {adminSessionUser.email ? ` (${adminSessionUser.email})` : ""}.
            </span>
          </div>
          <a
            href="/admin"
            className="inline-flex min-h-[38px] items-center rounded-[4px] bg-navy px-3 text-[12px] font-semibold text-white hover:bg-navy-800"
          >
            Open Admin Console
          </a>
        </div>
      ) : null}

      {notice === "admin-required" ? (
        <div
          role="status"
          className="mb-4 rounded-[4px] border border-rule-strong bg-canvas-well px-4 py-3 text-[13px] text-ink"
        >
          {isCustomerSignedIn && customerEmail
            ? `Signed in as customer (${customerEmail}). Use the Admin / Staff form below to open the Admin Console.`
            : "Sign in with an Admin / Staff account below to open the Admin Console."}
        </div>
      ) : null}

      <div className="rounded-[4px] border border-rule bg-paper-surface p-6 sm:p-7">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          Portal Access
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold uppercase leading-tight text-navy">
          Account Sign In
        </h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          {activeTab === "customer"
            ? "Access saved quote lists, submitted enquiries, and quotation PDFs."
            : "Sign in with SKYM staff credentials to manage enquiries, quotations, and catalogue data."}
        </p>

        {/* Two-option switch */}
        <div
          role="tablist"
          aria-label="Account sign-in type"
          className="mt-5 grid grid-cols-2 border border-rule-strong rounded-[4px] overflow-hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "customer"}
            onClick={() => switchTab("customer")}
            className={`min-h-[44px] px-3 text-[13px] font-semibold transition-colors ${
              activeTab === "customer"
                ? "bg-navy text-white"
                : "bg-white text-ink hover:bg-canvas-well"
            }`}
          >
            Customer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "admin"}
            onClick={() => switchTab("admin")}
            className={`min-h-[44px] border-l border-rule-strong px-3 text-[13px] font-semibold transition-colors ${
              activeTab === "admin"
                ? "bg-navy text-white"
                : "bg-white text-ink hover:bg-canvas-well"
            }`}
          >
            Admin / Staff
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-5 flex items-start gap-2.5 rounded-[4px] border border-status-dangerInk/40 bg-status-dangerBg px-3.5 py-2.5 text-[13px] text-status-dangerInk"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{error}</span>
          </div>
        ) : null}

        {activeTab === "customer" ? (
          <form onSubmit={handleCustomerSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="customer-email"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy"
              >
                Email
              </label>
              <input
                id="customer-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[15px] text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="customer-password"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy"
              >
                Password
              </label>
              <input
                id="customer-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[15px] text-ink"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <Link href="/register" className="font-semibold text-navy hover:underline">
                Create an account
              </Link>
              <Link href="/forgot-password" className="text-ink-muted hover:text-navy hover:underline">
                Forgot password
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in as Customer"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@skym.local"
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[15px] text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy"
              >
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[15px] text-ink"
              />
            </div>

            {showTotp ? (
              <div>
                <label
                  htmlFor="admin-totp"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy"
                >
                  6-Digit Authenticator Code (2FA)
                </label>
                <input
                  id="admin-totp"
                  name="totpCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 font-mono text-[15px] text-ink"
                />
                <p className="mt-1 text-[12px] text-ink-muted">
                  Shown because 2FA is active for this account.
                </p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to Admin Console"}
            </button>
          </form>
        )}
      </div>

      {/* Demo Credentials Box — ONLY rendered when DEMO_MODE=true && NODE_ENV!==production */}
      {demoMode && demoRows.length > 0 ? (
        <section
          aria-label="Demo accounts"
          className="mt-4 rounded-[4px] border border-rule bg-paper-surface"
        >
          <button
            type="button"
            onClick={() => setDemoOpen((v) => !v)}
            aria-expanded={demoOpen}
            className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-[13px] font-semibold text-navy hover:bg-canvas-well"
          >
            <span>Demo accounts (local testing only)</span>
            {demoOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {demoOpen ? (
            <div className="divide-y divide-rule border-t border-rule px-4">
              {demoRows.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink">
                      {acc.name}{" "}
                      <span className="font-mono text-[11px] font-normal text-ink-muted">
                        ({acc.roleLabel})
                      </span>
                    </p>
                    <p className="truncate font-mono text-[12px] text-ink-muted">
                      {acc.email} / {acc.password}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEmail(acc.email);
                      setPassword(acc.password);
                    }}
                    className="min-h-[44px] shrink-0 rounded-[4px] border border-rule-strong bg-white px-3.5 text-[12px] font-semibold text-navy hover:border-navy hover:bg-canvas-well"
                  >
                    Fill
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
