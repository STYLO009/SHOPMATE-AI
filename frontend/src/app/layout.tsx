import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { MotionConfig } from "framer-motion";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { BasketProvider } from "@/context/BasketContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AmbientBackground from "@/components/AmbientBackground";
import Footer from "@/components/Footer";
import ChatDock from "@/components/ChatDock";

/**
 * Typography: Sora for display/headings (geometric, slightly futuristic),
 * Inter for body copy. Both self-hosted by next/font so there is no
 * third-party request at runtime and no layout shift.
 */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShopMate AI — Autonomous Shopping Intelligence",
  description:
    "Agentic AI research assistant that searches, compares and ranks products with explainable recommendations.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05070f" },
    { media: "(prefers-color-scheme: light)", color: "#eef2fa" },
  ],
};

/**
 * Applies the persisted theme before hydration so the first paint already
 * matches day/night mode (no flash). Kept tiny and dependency-free.
 */
const themeScript = `(function(){try{var t=localStorage.getItem("shopmate-theme");if(!t){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sora.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <AmbientBackground />
        {/* reducedMotion="user" pairs with the global CSS reduced-motion
            block so Framer Motion honours the OS preference too. */}
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            <AuthProvider>
              <BasketProvider>
                {children}
                <Footer />
                <ChatDock />
              </BasketProvider>
            </AuthProvider>
          </ThemeProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
