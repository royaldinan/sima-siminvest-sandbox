import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SIMA | Interactive Simulation Sandbox - PT Sinar Mas Sekuritas (SimInvest)",
  description:
    "Interactive Simulation Sandbox for SIMA (SimInvest Intelligent Market-entry Assistant) by Team Sparkbyte (SMH26-TRGC2D, President University) for Martech Hackathon 2026 (1ENGAGE x Meta).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F4F6F8] text-[#0F172A] font-sans selection:bg-[#ECFDF5] selection:text-[#047857]">
        {children}
      </body>
    </html>
  );
}
