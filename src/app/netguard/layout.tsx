import { Syne, Manrope } from "next/font/google";

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const manrope = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
});

export default function NetGuardLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${syne.variable} ${manrope.variable} h-full`}>{children}</div>;
}
