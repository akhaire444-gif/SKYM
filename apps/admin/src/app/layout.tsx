import type { Metadata } from "next";
import localFont from "next/font/local";
import { SessionProvider } from "next-auth/react";
import "./globals.css";

const spaceGrotesk = localFont({
  src: [{ path: "../../public/fonts/space-grotesk-latin.woff2", weight: "500 700", style: "normal" }],
  variable: "--font-space-grotesk",
  display: "swap",
});

const ibmPlexSans = localFont({
  src: [{ path: "../../public/fonts/ibm-plex-sans-latin.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [{ path: "../../public/fonts/jetbrains-mono-latin.woff2", weight: "400 600", style: "normal" }],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SKYM Admin Operations Console",
    template: "%s | SKYM Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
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
        <SessionProvider basePath="/admin/api/auth">{children}</SessionProvider>
      </body>
    </html>
  );
}
