import * as React from "react";
import { ShieldCheck } from "lucide-react";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function WarrantyBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border border-[#07223F]/20 bg-[#E8F0FE] px-2 py-0.5 text-[11px] font-medium text-[#07223F]",
        className
      )}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#07223F]" strokeWidth={1.75} />
      Warranty and test certificate given
    </span>
  );
}

export function PriceOnRequestBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 font-mono text-[11px] font-medium text-ink",
        className
      )}
    >
      Price on request
    </span>
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[4px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange";
  const variants = {
    primary: "bg-orange text-navy-950 hover:bg-[#F37D47] active:bg-[#E05E22]",
    secondary: "bg-navy text-white hover:bg-navy-800",
    outline: "border border-rule-strong bg-white text-ink hover:border-navy hover:bg-canvas-well",
    ghost: "text-ink-muted hover:bg-canvas-well hover:text-ink",
    danger: "bg-status-dangerInk text-white hover:opacity-90",
  };
  const sizes = {
    sm: "min-h-[36px] px-3 py-1.5 text-[13px]",
    md: "min-h-[44px] px-4 py-2 text-[14px]",
    lg: "min-h-[48px] px-5 py-2.5 text-[15px]",
  };
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}
