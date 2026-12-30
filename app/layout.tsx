import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tarnfield submission triage",
  description:
    "Agents prepare each broker submission. A person makes every decision.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
