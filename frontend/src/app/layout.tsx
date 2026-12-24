import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { MaintenancePage } from "@/components/maintenance";

// Temporary maintenance switch. Set to false (or remove) to restore the site.
const MAINTENANCE_MODE = true;

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "DZ Store | متجر الجزائر - الدفع عند الاستلام",
    template: "%s | DZ Store",
  },
  description: "متجر إلكتروني جزائري شامل: تجميل، أزياء، ديكور، إلكترونيات، ومستلزمات صيفية. دفع عند الاستلام وتوصيل لـ 58 ولاية.",
  keywords: ["متجر الجزائر", "الدفع عند الاستلام", "COD Algeria", "تسوق أونلاين الجزائر", "DZ Store"],
  openGraph: {
    title: "DZ Store | متجر الجزائر",
    description: "تسوق منتجات متنوعة مع الدفع عند الاستلام والتوصيل لكل الولايات.",
    locale: "ar_DZ",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`}>
      <body className="min-h-full bg-slate-50 text-slate-900 antialiased">
        {MAINTENANCE_MODE ? <MaintenancePage /> : <Providers>{children}</Providers>}
      </body>
    </html>
  );
}
