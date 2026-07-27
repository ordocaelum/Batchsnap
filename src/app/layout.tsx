import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BatchSnap — Municipal Pour Logs in 60 Seconds",
  description:
    "Log concrete pours, capture environment telemetry, and dispatch un-editable Municipal Pour Log PDFs straight to city inspectors.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
