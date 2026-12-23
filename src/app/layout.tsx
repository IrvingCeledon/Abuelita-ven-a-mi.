import type { Metadata } from "next";
import { fuentes } from "@/components/base/fuentes";
import "./globals.css";

export const metadata: Metadata = {
  title: "Museum of Scams",
  description: "Meet the five animals behind the most common scams, and learn to spot them.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fuentes} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
