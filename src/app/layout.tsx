import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans, Hind_Siliguri } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const head = Funnel_Display({ subsets: ["latin"], variable: "--font-head" });
const body = Funnel_Sans({ subsets: ["latin"], variable: "--font-body" });
// Supplies the taka sign, which the Funnel fonts do not have.
const taka = Hind_Siliguri({ subsets: ["bengali"], weight: "400", variable: "--font-taka", preload: false });

const description = "Buy and sell used laptops, phones, tablets and watches in Bangladesh, with a clear condition grade on every device.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title: { default: "Tech.com: good tech, second owner", template: "%s | Tech.com" },
  description,
  openGraph: { type: "website", siteName: "Tech.com", description, images: ["/images/scenes/hero.jpg"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
  ],
};

const themeScript = `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable} ${taka.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
