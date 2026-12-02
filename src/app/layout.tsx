import type { Metadata, Viewport } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/shared/Providers';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700', '800', '900'],
});

export const metadata: Metadata = {
  title: 'نظام إدارة تسميع القرآن الكريم',
  description: 'نظام متكامل لإدارة وتتبع تسميع القرآن الكريم للطلاب مع لوحات قيادة متقدمة',
  manifest: '/manifest.json',
  keywords: ['قرآن', 'تسميع', 'إدارة', 'طلاب', 'معلم'],
  authors: [{ name: 'نظام تسميع القرآن' }],
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'تسميع القرآن',
  },
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    title: 'نظام إدارة تسميع القرآن الكريم',
    description: 'نظام متكامل لإدارة وتتبع تسميع القرآن الكريم',
  },
};

export const viewport: Viewport = {
  themeColor: '#065f46',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <meta name="apple-touch-fullscreen" content="yes" />
        {/* 1) Netlify injects an HTML comment into <head>; drop it before React hydrates (else error #418).
            2) Inside the installed app only (Android app: user agent carries "WaqarApp"; iPhone/Android
            home-screen web app: display-mode standalone): mark the page,
            skip the marketing landing page and lock pinch-zoom, before anything paints. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var hc=document.head.childNodes;for(var i=hc.length-1;i>=0;i--){if(hc[i].nodeType===8)hc[i].parentNode.removeChild(hc[i]);}}catch(e){}})();(function(){try{var app=/WaqarApp/.test(navigator.userAgent)||navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;if(!app)return;var d=document.documentElement;d.classList.add('native-app');if(location.pathname==='/'){d.style.visibility='hidden';location.replace('/login');}var m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${cairo.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
