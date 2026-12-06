import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import Providers from "@/components/Providers";
import SiteHeader from "@/components/SiteHeader";
import MobileTabs from "@/components/MobileTabs";
import MiniPlayer from "@/components/MiniPlayer";
import NowPlaying from "@/components/NowPlaying";
import Engine from "@/components/Engine";
import Dialogs from "@/components/Dialogs";
import Toaster from "@/components/Toaster";
import Shortcuts from "@/components/Shortcuts";
import Watermark from "@/components/Watermark";
import Ambient from "@/components/Ambient";

export const metadata: Metadata = {
  title: { default: "My Music Box", template: "%s | My Music Box" },
  description: "A luxury vintage player for your own audio files and YouTube links.",
  applicationName: "My Music Box",
  authors: [{ name: "KpolitX" }],
  creator: "KpolitX",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Music Box", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#F7E8DC",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-walnut focus:px-4 focus:py-2 focus:text-cream">
            Skip to content
          </a>
          <Ambient />
          <SiteHeader />
          <main id="main" className="page-in mx-auto max-w-6xl px-4 pb-44 pt-8 md:pb-36">{children}
            <footer className="mt-16 border-t border-brass-soft/70 pt-6"><Watermark /></footer>
          </main>
          <MiniPlayer />
          <MobileTabs />
          <Engine />
          <NowPlaying />
          <Dialogs />
          <Toaster />
          <Shortcuts />
        </Providers>
      </body>
    </html>
  );
}
