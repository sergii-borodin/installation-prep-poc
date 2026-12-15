import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unicontrol – klargøring til montering",
  description: "Installation prep prototype",
};

// Danish is the default language (CLAUDE.md); the wizard can switch to English.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="da">
      <body>{children}</body>
    </html>
  );
}
