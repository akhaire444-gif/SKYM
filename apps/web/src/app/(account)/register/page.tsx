"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, company, city, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login");
        return;
      }

      router.push("/my-enquiries");
      router.refresh();
    } catch {
      setError("Unable to register right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-5">
      <div className="rounded-[4px] border border-rule bg-white p-6">
        <h1 className="font-display text-[24px] font-bold text-navy">
          Create Buyer Account
        </h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          Register to save your RFQ list across sessions and track quotation PDFs.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="reg-name" className="block text-[12px] font-semibold text-navy">
              Full Name *
            </label>
            <input
              id="reg-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="block text-[12px] font-semibold text-navy">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-[12px] font-semibold text-navy">
                Phone / Mobile
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 font-mono text-[14px] text-ink"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-company" className="block text-[12px] font-semibold text-navy">
                Company Name
              </label>
              <input
                id="reg-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
              />
            </div>
            <div>
              <label htmlFor="reg-city" className="block text-[12px] font-semibold text-navy">
                City
              </label>
              <input
                id="reg-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-[12px] font-semibold text-navy">
              Password * (min 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-3 py-2 text-[13px] text-status-dangerInk"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>

        <p className="mt-5 border-t border-rule pt-4 text-[13px] text-ink-muted">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-navy hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
