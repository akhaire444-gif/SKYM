"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  ClipboardList,
  Menu,
  X,
  Phone,
  MapPin,
  User,
  LogOut,
} from "lucide-react";
import { useQuoteCart } from "@/components/quote/QuoteContext";

interface SiteHeaderProps {
  companyName: string;
  address: string;
  puMobile: string;
  castersMobile: string;
  email?: string;
  logoUrl?: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/load-selector", label: "Load Selector" },
  { href: "/custom-development", label: "Custom PU" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({
  companyName,
  address,
  puMobile,
  castersMobile,
  email,
  logoUrl = "/brand/skym-logo.webp",
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { totalCount } = useQuoteCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[4px] focus:bg-orange focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-navy-950"
      >
        Skip to main content
      </a>
      {/* Top Utility Bar */}
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-container-max flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[12px] sm:px-5">
          <div className="flex items-center gap-1.5 text-white/85">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-orange" strokeWidth={1.75} />
            <span className="truncate max-w-[320px] sm:max-w-none">
              Bhosari, Haveli, Pune – 411039
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums-lining">
            <a
              href={`tel:${puMobile}`}
              className="inline-flex items-center gap-1.5 text-white/90 hover:text-white"
            >
              <Phone className="h-3 w-3 text-orange" strokeWidth={1.75} />
              <span>{puMobile}</span>
              <span className="hidden text-white/60 sm:inline">(PU Components)</span>
            </a>
            <a
              href={`tel:${castersMobile}`}
              className="inline-flex items-center gap-1.5 text-white/90 hover:text-white"
            >
              <Phone className="h-3 w-3 text-orange" strokeWidth={1.75} />
              <span>{castersMobile}</span>
              <span className="hidden text-white/60 sm:inline">(Casters &amp; Trolleys)</span>
            </a>
            {email ? (
              <a
                href={`mailto:${email}`}
                className="hidden text-white/90 hover:text-white md:inline"
              >
                {email}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="mx-auto flex max-w-container-max items-center justify-between gap-4 px-4 py-2.5 sm:px-5">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[4px] border border-rule bg-white">
            <Image
              src={logoUrl}
              alt={`${companyName} logo`}
              fill
              sizes="40px"
              className="object-contain p-0.5"
              priority
            />
          </div>
          <div className="leading-tight">
            <span className="block font-display text-[15px] font-bold tracking-tight text-navy sm:text-[17px]">
              {companyName}
            </span>
            <span className="block text-[11px] font-medium text-ink-muted">
              Engineering • Trading • Consultancy
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`min-h-[44px] inline-flex items-center px-3 text-[14px] font-medium transition-colors ${
                  active
                    ? "border-b-2 border-navy text-navy font-semibold"
                    : "text-ink-muted hover:text-navy"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {session?.user?.role === "CUSTOMER" ? (
            <div className="flex items-center gap-2">
              <Link
                href="/my-enquiries"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] font-medium text-ink hover:border-navy"
              >
                <User className="h-3.5 w-3.5" strokeWidth={1.75} />
                My account
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-rule px-2.5 text-ink-muted hover:border-navy hover:text-ink"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] font-medium text-ink hover:border-navy"
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign in
            </Link>
          )}

          <Link
            href="/quote"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-rule-strong bg-white px-3.5 text-[13px] font-semibold text-navy hover:border-navy"
          >
            <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
            <span>Quote List</span>
            <span className="inline-flex min-w-[22px] items-center justify-center rounded-[2px] bg-navy px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums-lining">
              {totalCount}
            </span>
          </Link>

          <Link
            href="/quote"
            className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] active:bg-[#E05E22]"
          >
            Request Quote
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/quote"
            className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-rule-strong bg-white px-2.5 text-navy"
          >
            <ClipboardList className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="sr-only">Quote List (</span>
            <span className="ml-1 font-mono text-[12px] font-bold tabular-nums-lining">
              {totalCount}
            </span>
            <span className="sr-only"> items)</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-rule-strong bg-white text-navy"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div className="border-t border-rule bg-white px-4 py-4 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`min-h-[44px] flex items-center rounded-[4px] px-3 text-[15px] font-medium ${
                    active ? "bg-navy text-white" : "text-ink hover:bg-canvas-well"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-rule pt-4">
            {session?.user?.role === "CUSTOMER" ? (
              <>
                <Link
                  href="/my-enquiries"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center gap-2 rounded-[4px] border border-rule-strong font-medium text-ink"
                >
                  <User className="h-4 w-4" />
                  My account
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-2 rounded-[4px] border border-rule text-ink-muted"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] flex items-center justify-center gap-2 rounded-[4px] border border-rule-strong font-medium text-ink"
              >
                <User className="h-4 w-4" />
                Sign in
              </Link>
            )}
            <Link
              href="/quote"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] flex items-center justify-center rounded-[4px] bg-orange font-semibold text-navy-950"
            >
              Request Quote ({totalCount})
            </Link>
          </div>
          <p className="mt-4 text-[12px] text-ink-muted">{address}</p>
        </div>
      ) : null}
    </header>
  );
}
