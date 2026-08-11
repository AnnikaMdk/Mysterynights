import type { Metadata, Viewport } from "next";
import { Special_Elite, Courier_Prime } from "next/font/google";
import SessionProvider from "@/components/SessionProvider";
import FogTransition from "@/components/FogTransition";
import Ambience from "@/components/Ambience";
import BadgeIntake from "@/components/BadgeIntake";
import "./globals.css";

const specialElite = Special_Elite({
  variable: "--font-special-elite",
  weight: "400",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mystery Nights",
  description: "An investigation. Bring your own conclusions.",
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  width: "device-width",
  initialScale: 1,
  // The pinboard has its own pan/zoom, but the rest of the app should still
  // let people pinch to read.
  maximumScale: 5,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${specialElite.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#0b0a09]">
        <SessionProvider>
          <Ambience />
          <BadgeIntake />
          <FogTransition>{children}</FogTransition>
        </SessionProvider>
      </body>
    </html>
  );
}
