import type { Metadata } from "next";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Per Diem Menu Browser",
  description: "Multi-location menu browser built on Square's Catalog & Locations APIs",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
