/**
 * DO NOT ADD MANUAL <head> ELEMENTS HERE — causes a hydration crash and
 * breaks ALL client-side navigation site-wide (every link appears to "return
 * to the homepage"). Next.js manages <head> itself in the App Router. Put
 * scripts in <body> using next/script with strategy="afterInteractive".
 * Root cause history: commit 627f7b9.
 */
import type { Metadata } from "next";
import { Bebas_Neue, Lora, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import Navigation from "./components/Navigation";
import SiteFooter from "./components/SiteFooter";
import BackButton from "./components/BackButton";
import BackToTop from "./components/BackToTop";
import JsonLd from "./components/JsonLd";
import "./globals.css";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
});

// Body text is a serif (Lora); the wordmark uses Playfair Display; Bebas Neue stays for headlines and buttons.
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["700"],
});

const description =
  "Canada's free barcode scanner for food, beer, wine and supplements. Scan any product and get an instant no-BS score out of 100. Scores you can't buy — just the data.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.gorillafuel.ca"),
  title: "Gorilla Fuel — Scan Any Barcode, Get a Health Score (Canada)",
  description,
  // Search Console / Bing Webmaster ownership tags. Set GOOGLE_SITE_VERIFICATION and BING_SITE_VERIFICATION
  // in the Vercel project env; nothing is rendered while they are unset.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  icons: {
    icon: "/gorilla-fuel-icon.png",
    apple: "/gorilla-fuel-icon.png",
  },
  openGraph: {
    title: "Gorilla Fuel — Scan It. Score It. Know It.",
    description,
    type: "website",
    url: "/",
    siteName: "Gorilla Fuel",
    // Dynamic weekly-picks share card (1200×630). Regenerates hourly.
    images: [{ url: "/api/og/picks", width: 1200, height: 630, alt: "Gorilla Fuel — This Week's Gorilla Picks" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gorilla Fuel — Scan It. Score It. Know It.",
    description,
    images: ["/api/og/picks"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bebasNeue.variable} ${lora.variable} ${playfair.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Light is the default; apply a saved dark choice before first paint (no flash). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(localStorage.getItem('gf-theme')==='dark')document.documentElement.setAttribute('data-theme','dark')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-body">
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Gorilla Fuel",
              url: "https://www.gorillafuel.ca",
              inLanguage: "en-CA",
              potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: "https://www.gorillafuel.ca/search?q={search_term_string}" },
                "query-input": "required name=search_term_string",
              },
            },
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Gorilla Fuel",
              url: "https://www.gorillafuel.ca",
              logo: "https://www.gorillafuel.ca/gorilla-fuel-icon.png",
            },
          ]}
        />
        <Navigation />
        <div className="flex-1 flex flex-col">{children}</div>
        <SiteFooter />
        {/* Global floating nav — every page gets Back (bottom-left) + Back-to-top (bottom-right). */}
        <BackButton />
        <BackToTop />
        <Analytics />
        <Script strategy="afterInteractive" id="sw-register">
          {`if('serviceWorker' in navigator){
  var hadController = !!navigator.serviceWorker.controller, refreshing = false;
  // A new worker taking control means an update activated (skipWaiting +
  // clients.claim). Reload ONCE to pick it up — but only if a worker was
  // already controlling this page (a genuine update), never on first install,
  // and guarded so it can't loop.
  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if (refreshing) return;
    refreshing = true;
    if (hadController) window.location.reload();
  });
  // updateViaCache:'none' forces the browser to always revalidate sw.js itself
  // (not serve it from HTTP cache), so new deploys are detected reliably.
  navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function(reg){
    reg.update();
    // iOS standalone PWAs relaunch from background without a full reload —
    // check for a new worker every time the app returns to the foreground.
    document.addEventListener('visibilitychange', function(){
      if (document.visibilityState === 'visible') reg.update();
    });
  }).catch(function(){});
}`}
        </Script>
        {GA_ID && (
          <>
            <Script
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            />
            <Script strategy="afterInteractive" id="ga-init">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
