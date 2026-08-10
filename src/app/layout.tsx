import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NeverSkip — Never miss a workout again",
  description:
    "NeverSkip is a gym accountability app. Set your training days, join a circle of friends, and check in daily — the least consistent person owes the group.",
};

export const viewport: Viewport = {
  themeColor: "#ff6b00",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#1c1c1e]">
        <header className="border-b border-black/5 sticky top-0 bg-white/80 backdrop-blur z-50">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-[17px] tracking-tight flex items-center gap-2 group">
              <span className="relative w-7 h-7 rounded-lg overflow-hidden inline-block animate-glow transition-transform group-hover:scale-110">
                <Image src="/logo.png" alt="NeverSkip" fill sizes="28px" className="object-cover" priority />
              </span>
              NeverSkip
            </Link>
            <nav className="flex items-center gap-6 text-[14px] font-medium text-[#3a3a3c]">
              <Link href="/#features" className="hidden sm:inline hover:text-black transition-colors">Features</Link>
              <Link href="/#how-it-works" className="hidden sm:inline hover:text-black transition-colors">How it works</Link>
              <Link
                href="/#get-app"
                className="bg-[var(--brand)] text-white px-3.5 sm:px-4 py-2 rounded-full hover:bg-[var(--brand-dark)] transition-all hover:scale-105 whitespace-nowrap"
              >
                Get the app
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-black/5">
          <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#6b6b70]">
            <p>© {new Date().getFullYear()} NeverSkip. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <Link href="/privacy" className="hover:text-black transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-black transition-colors">Terms of Service</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
