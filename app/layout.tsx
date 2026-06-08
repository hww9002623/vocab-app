import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono, Fraunces, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { BrandMark } from "@/components/brand-mark";
import { MobileNav } from "@/components/mobile-nav";
import { ToastProvider } from "@/components/ui";
import { HydrateGuard } from "@/components/hydrate-guard";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
  preload: false,
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "词脉 · 深圳职高英语词汇助手",
  description:
    "深圳职高英语词汇学习助手。拍照提取单词、间隔重复背诵、AI阅读训练，安静地掌握每一个词。",
  applicationName: "词脉",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "词脉",
  },
  icons: {
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5, // 允许缩放
  userScalable: true, // 允许用户缩放
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F0E6" },
    { media: "(prefers-color-scheme: dark)", color: "#1A1815" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="词脉" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        {process.env.NODE_ENV !== "production" && (
          <Script
            id="dev-patch"
            strategy="beforeInteractive"
            dangerouslySetInnerHTML={{
              __html: [
                // 抑制 Next.js devtools draggable 触摸异常
                `window.addEventListener("error",function(e){if(e.message&&e.message.indexOf("releasePointerCapture")!==-1){e.preventDefault();return true}})`,
                // 注销旧 SW + 清缓存（在 React 水合前完成）
                `if("serviceWorker" in navigator){navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(s){s.unregister()})}).then(function(){if("caches"in window){caches.keys().then(function(k){k.forEach(function(n){caches.delete(n)})})}})}`,
              ].join(";"),
            }}
          />
        )}
        {process.env.NODE_ENV === "production" && (
          <Script
            id="sw-register"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `if("serviceWorker" in navigator){window.addEventListener("load",()=>{navigator.serviceWorker.register("/sw.js").catch(()=>{})})}`,
            }}
          />
        )}
      </head>
      <body className="bg-paper text-ink antialiased">
        <ToastProvider>
          <HydrateGuard>
            <div className="relative mx-auto flex min-h-dvh w-full max-w-[1320px]">
              <Nav />
              <main className="relative flex-1 min-w-0 border-l border-rule/60 pb-[calc(56px+env(safe-area-inset-bottom,0px))] md:pb-0">
                {children}
                <BrandMark />
              </main>
            </div>
            <MobileNav />
          </HydrateGuard>
        </ToastProvider>
      </body>
    </html>
  );
}
