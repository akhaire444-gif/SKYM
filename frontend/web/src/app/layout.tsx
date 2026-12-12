import type { Metadata } from "next";
import localFont from "next/font/local";
import { AuthProvider } from "@/components/account/AuthContext";
import { QuoteProvider } from "@/components/quote/QuoteContext";
import "./globals.css";

const spaceGrotesk = localFont({
  src: [
    { path: "../../public/fonts/space-grotesk-latin.woff2", weight: "500 700", style: "normal" },
  ],
  variable: "--font-space-grotesk",
  display: "swap",
});

const ibmPlexSans = localFont({
  src: [
    { path: "../../public/fonts/ibm-plex-sans-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    { path: "../../public/fonts/jetbrains-mono-latin.woff2", weight: "400 600", style: "normal" },
  ],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SKYM TECH SOLUTIONS — Casters, Wheels, Trolleys & PU Components",
    template: "%s | SKYM TECH SOLUTIONS",
  },
  description:
    "SKYM TECH SOLUTIONS (Bhosari, Pune) — Engineering, Trading & Consultancy for industrial casters, wheels, trolleys, and custom polyurethane components.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <AuthProvider>
          <QuoteProvider>{children}</QuoteProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
