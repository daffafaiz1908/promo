import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sentul City - Hunian Premium di Kawasan Kota Mandiri Bogor",
  description:
    "Semua ada di Sentul City. Rumah premium, lingkungan hijau, fasilitas lengkap, dan akses strategis dalam satu kawasan kota mandiri terbesar di Bogor. Isi form untuk mendapatkan promo spesial.",
  icons: {
    icon: [{ url: "/images/logo-sentul-city.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#232d5c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <head />
      <body>{children}</body>
    </html>
  );
}
