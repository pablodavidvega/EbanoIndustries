import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { Suspense } from "react";
import CuentaLink, { CuentaIcono } from "@/components/layout/CuentaLink";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { site } from "@/lib/site";
import { getCategorias } from "@/lib/api";
import "./globals.css";

// Sans geométrica para texto y navegación
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

// Serif elegante para títulos
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: `${site.name} | Muebles para tu hogar`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const categorias = await getCategorias();

  return (
    <html lang="es-CO" className={`${jost.variable} ${cormorant.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Navbar
          categorias={categorias.map(({ nombre, slug }) => ({ nombre, slug }))}
          cuenta={
            <Suspense fallback={<CuentaIcono />}>
              <CuentaLink />
            </Suspense>
          }
        />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppButton />
      </body>
    </html>
  );
}
