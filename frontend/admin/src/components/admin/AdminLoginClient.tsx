"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError } from "@skym/api-client";
import type { DemoAccountDescriptor } from "@skym/shared-types";
import { AlertCircle, ChevronDown, ChevronUp, Lock, Moon, Sun } from "lucide-react";
import { browserApi } from "@/lib/api";

interface AdminLoginClientProps {
  callbackUrl: string;
  demoMode: boolean;
  demoAdmins: DemoAccountDescriptor[];
}

export function AdminLoginClient({
  callbackUrl,
  demoMode,
  demoAdmins,
}: AdminLoginClientProps) {
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showTotp, setShowTotp] = useState(false);
  const [demoOpen, setDemoOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await browserApi.post("/api/v1/admin/auth/login", {
        body: {
          email,
          password,
          ...(showTotp && totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
        },
      });

      const dest = callbackUrl.startsWith("/") ? callbackUrl : "/";
      router.push(dest);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "2FA_REQUIRED") {
        setShowTotp(true);
        setError("Enter the 6-digit authenticator code configured for this account.");
      } else if (err instanceof ApiClientError && err.status === 429) {
        setError(err.message);
      } else {
        setError(
          "Invalid email or password. After 5 failed attempts, sign-in is locked for 15 minutes."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={
        dark
          ? "dark min-h-screen bg-console-darkBg text-slate-100"
          : "min-h-screen bg-console-bg text-ink"
      }
    >
      {/* Top Operations Strip — zero warm paper, zero brand orange */}
      <header className="flex items-center justify-between border-b border-console-border bg-console-panel px-4 py-2.5 text-[12px] dark:border-console-darkBorder dark:bg-console-darkPanel sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:text-slate-400">
          SKYM OPERATIONS CONSOLE · /admin
        </span>
        <div className="flex items-center gap-2">
          {demoMode ? (
            <span className="rounded-[2px] border border-console-borderStrong bg-console-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-navy dark:border-console-darkBorder dark:bg-console-darkSubtle dark:text-sky-300">
              DEMO MODE
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            aria-label={dark ? "Switch to light console theme" : "Switch to dark console theme"}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[4px] border border-console-border bg-console-bg text-ink-muted hover:text-ink dark:border-console-darkBorder dark:bg-console-darkBg dark:text-slate-300"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main id="main-content" className="mx-auto flex max-w-md flex-col items-center px-4 py-12">
        <div className="w-full rounded-[4px] border border-console-border bg-console-panel p-6 shadow-panel dark:border-console-darkBorder dark:bg-console-darkPanel">
          <div className="inline-flex items-center gap-1.5 rounded-[2px] border border-console-border bg-console-bg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:border-console-darkBorder dark:bg-console-darkSubtle dark:text-slate-300">
            <Lock className="h-3 w-3" />
            Restricted Staff Console · 8h Idle Timeout
          </div>

          <h1 className="mt-4 font-display text-[22px] font-bold text-ink dark:text-slate-100">
            Admin Sign In
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted dark:text-slate-400">
            Authorized SKYM TECH SOLUTIONS personnel only.
          </p>

          {error ? (
            <div
              role="alert"
              aria-live="assertive"
              className="mt-4 flex items-start gap-2 rounded-[4px] border border-status-dangerInk/40 bg-status-dangerBg px-3 py-2 text-[13px] text-status-dangerInk"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="console-admin-email"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:text-slate-300"
              >
                Admin Email
              </label>
              <input
                id="console-admin-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[4px] border border-console-borderStrong bg-white px-3 text-[14px] text-ink dark:border-console-darkBorder dark:bg-console-darkBg dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="console-admin-password"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:text-slate-300"
              >
                Password
              </label>
              <input
                id="console-admin-password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[4px] border border-console-borderStrong bg-white px-3 text-[14px] text-ink dark:border-console-darkBorder dark:bg-console-darkBg dark:text-slate-100"
              />
            </div>

            {showTotp ? (
              <div>
                <label
                  htmlFor="console-admin-totp"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted dark:text-slate-300"
                >
                  6-Digit Authenticator Code (2FA)
                </label>
                <input
                  id="console-admin-totp"
                  name="totpCode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  className="mt-1 h-[42px] w-full rounded-[4px] border border-console-borderStrong bg-white px-3 font-mono text-[14px] text-ink dark:border-console-darkBorder dark:bg-console-darkBg dark:text-slate-100"
                />
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] w-full rounded-[4px] bg-navy px-4 text-[14px] font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to Console"}
            </button>
          </form>

          {demoMode && demoAdmins.length > 0 ? (
            <section
              aria-label="Demo admin accounts"
              className="mt-5 rounded-[4px] border border-console-border bg-console-bg dark:border-console-darkBorder dark:bg-console-darkBg"
            >
              <button
                type="button"
                onClick={() => setDemoOpen((v) => !v)}
                aria-expanded={demoOpen}
                className="flex min-h-[40px] w-full items-center justify-between px-3 py-2 text-left text-[12px] font-semibold text-ink dark:text-slate-200"
              >
                <span>Demo admin accounts (local testing only)</span>
                {demoOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {demoOpen ? (
                <div className="divide-y divide-console-border border-t border-console-border px-3 dark:divide-console-darkBorder dark:border-console-darkBorder">
                  {demoAdmins.map((acc) => (
                    <div key={acc.email} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink dark:text-slate-200">
                          {acc.name} ({acc.roleLabel})
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted dark:text-slate-400">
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
                        className="min-h-[34px] shrink-0 rounded-[4px] border border-console-borderStrong bg-white px-2.5 text-[12px] font-medium text-navy hover:border-navy dark:border-console-darkBorder dark:bg-console-darkPanel dark:text-sky-300"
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

        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          className="mt-4 text-[12px] font-medium text-ink-muted hover:text-navy dark:text-slate-400 dark:hover:text-white"
        >
          Return to public site →
        </a>
      </main>
    </div>
  );
}
