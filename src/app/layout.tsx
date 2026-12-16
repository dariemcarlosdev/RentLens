import type { Metadata, Viewport } from "next";
import { Funnel_Display, Host_Grotesk } from "next/font/google";
import "./globals.css";

const body = Host_Grotesk({ variable: "--ff-body", subsets: ["latin"] });
const display = Funnel_Display({ variable: "--ff-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RentLens · Simulador de mudanza",
  description: "¿Renovar en Palmetto Place o mudarte? Compara el costo real en dólares.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "RentLens", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f7f9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
