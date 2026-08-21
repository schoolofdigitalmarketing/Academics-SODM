import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Academics SODM",
  description: "Internal department record platform — School of Digital Marketing",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
