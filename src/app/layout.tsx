import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display-loaded",
});

const body = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body-loaded",
});

export const metadata: Metadata = {
  title: "Besol · Catálogo digital",
  description:
    "Catálogo interactivo de lencería, corsetería y más. Consultá disponibilidad y pedí por WhatsApp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${display.variable} ${body.variable}`}>
        <CartProvider>
          <SiteHeader />
          <main id="contenido-principal">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}
