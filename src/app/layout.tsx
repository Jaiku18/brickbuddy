import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "@/components/bricks/bricks.css";

// Variable Inter (no fixed weights), so the theme's in-between Medium (560)
// renders as set.
const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BrickBuddy: name anything, build it in bricks",
  description: "Name anything and get a 3D brick model with step-by-step building instructions and a parts list. Built with OpenUI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
