import type { Metadata } from "next";
import { Geist, Geist_Mono, Anton, Yellowtail } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const anton = Anton({ variable: "--font-display", weight: "400", subsets: ["latin"] });
const script = Yellowtail({ variable: "--font-script", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GRAND SLOT XMAS — Christmas Slot Machine in Neon City",
  description: "Pull the lever, mint a holographic Christmas relic card, climb the live global leaderboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} ${script.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
