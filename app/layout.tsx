import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = {
  title: "TaalAvontuur · Afrikaans for little explorers",
  description: "Explore Afrikaans sounds and words in short, playful lessons.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
