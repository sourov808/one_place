import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "one_place",
  description: "Ask about your GitHub, Gmail and Google Calendar in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
