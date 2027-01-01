import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Atkinson_Hyperlegible_Next, JetBrains_Mono, Lexend } from 'next/font/google';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import './globals.css';
import { INTL_LOCALE_TAGS, type Locale } from '@/i18n/config';
import { WebMCPProvider } from '@/components/providers/webmcp-provider';
import { AccessibilityProvider } from '@/components/providers/accessibility-provider';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/components/providers/auth-provider';
import { SkipNav } from '@/components/accessibility/skip-nav';
import ClassicNavbar from '@/components/layout/classic-navbar';
import { Footer } from '@/components/layout/footer';
import DisabilityObservanceBanner from '@/components/layout/disability-observance-banner';

import VisitorTracker from '@/components/layout/lazy-visitor-tracker';
import EngelsizAI from '@/components/layout/lazy-engelsiz-ai';
import {isCopilotEnabled} from '@/lib/ai-copilot-config';
import AccessibilityInspector from '@/components/accessibility/lazy-accessibility-inspector';
import CookieConsentBanner from '@/components/layout/lazy-cookie-consent';

const headingFont = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jakarta',
  display: 'swap',
});

const bodyFont = Atkinson_Hyperlegible_Next({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-atkinson',
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['Verdana', 'Segoe UI', 'Arial', 'sans-serif'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jetbrains',
  display: 'swap',
  preload: false,
});

const lexendFont = Lexend({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-lexend',
  display: 'swap',
  preload: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#12161c',
};

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = 'https://engelsizforum.com';
  const ogImageUrl = `${baseUrl}/og-image.png?v=3`;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('common.meta');

  return {
    metadataBase: new URL(baseUrl),
    title: t('title'),
    description: t('description'),
    keywords: locale==='en'?['EngelsizForum','disability rights','accessible forum','disability community','Balthazard calculator']:['EngelsizForum','engelli hakları','erişilebilir forum','engelli topluluğu','Balthazard hesaplama'],
    authors: [{ name: 'EngelsizForum Ekibi' }],
    creator: 'EngelsizForum',
    publisher: 'EngelsizForum',
    robots: process.env.VERCEL_ENV === 'preview' ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
        { url: '/favicon.png', type: 'image/png', sizes: '48x48' },
        { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      ],
      apple: [
        { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
      ],
      shortcut: ['/favicon.ico'],
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: baseUrl,
      siteName: 'Engelsiz Forum',
      type: 'website',
      locale: INTL_LOCALE_TAGS[locale].replace('-', '_'),
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          alt: t('ogAlt'),
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
      images: [ogImageUrl],
    },
    formatDetection: {
      telephone: false,
      address: false,
      email: false,
    },
    manifest: '/manifest.json',
  };
}

function siteStructuredData(locale: string) {
 const en=locale==='en';
 return {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://engelsizforum.com/#organization",
      "name": "EngelsizForum",
      "alternateName": "Engelsiz Forum",
      "url": "https://engelsizforum.com",
      "logo": {
        "@type": "ImageObject",
        "url": "https://engelsizforum.com/icon.png",
        "width": 192,
        "height": 192
      },
      "description": en ? "Community, accessibility resources and information sharing for disabled people, families and supporters." : "Engelli bireyler, yakınları ve destekçiler için topluluk, erişilebilirlik kaynakları ve bilgi paylaşımı.",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "İstanbul",
        "addressRegion": "İstanbul",
        "addressCountry": "TR"
      },
      "knowsAbout": ["Accessibility", "Disability Rights", "Community Support", "Assistive Technology", "Generative Engine Optimization", "Balthazard Formula", "Vehicle Tax Exemption"],
      "makesOffer": {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Service",
          "name": en ? "Community and mutual support platform" : "Topluluk ve dayanışma platformu"
        }
      },
      "accessibilityFeature": ["highContrastDisplay", "displayTransformability"]
    },
    {
      "@type": "WebSite",
      "@id": "https://engelsizforum.com/#website",
      "url": "https://engelsizforum.com",
      "name": "Engelsiz Forum",
      "description": en ? "Disability community, rights information and informational calculators." : "Engelli topluluğu, haklar ve bilgilendirici hesaplama platformu.",
      "publisher": { "@id": "https://engelsizforum.com/#organization" },
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": "https://engelsizforum.com/search?q={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      },
      "inLanguage": ["tr-TR", "en-US"]
    },
    {
      "@type": "WebApplication",
      "@id": "https://engelsizforum.com/#webapplication",
      "name": "Engelsiz Forum",
      "url": "https://engelsizforum.com",
      "applicationCategory": "CommunityApplication",
      "operatingSystem": "All",
      "description": en ? "Forum, information guides and informational Balthazard and vehicle tax calculators." : "Forum, bilgi rehberleri ve bilgilendirici Balthazard ve ÖTV hesaplayıcıları.",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "TRY"
      }
    },
    {
      "@type": "Person",
      "@id": "https://engelsizforum.com/#person",
      "name": "EngelsizForum Ekibi",
      "url": "https://engelsizforum.com/about",
      "sameAs": [
        "https://www.linkedin.com/company/engelsizforum",
        "https://www.linkedin.com/in/miracbirben"
      ],
      "worksFor": { "@id": "https://engelsizforum.com/#organization" }
    }
  ]
 };
}

/**
 * Applies the saved theme and reading font (data-theme / data-reading-font on <html>)
 * before first paint so visitors never see a flash of the default look.
 * Mirrors resolveTheme() and resolveReadingFont() in lib/theme.ts.
 */
const THEME_BOOTSTRAP_SCRIPT = `(function(){var d=document.documentElement;try{var p={},t='dark',f='default',z='md';var s=localStorage.getItem('engelsiz_a11y_prefs');if(s){p=JSON.parse(s)||{};}if(['dark','light','sepia','system'].indexOf(p.theme)!==-1)t=p.theme;if(t==='system')t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(['default','lexend','opendyslexic'].indexOf(p.readingFont)!==-1)f=p.readingFont;if(['sm','md','lg','xl'].indexOf(p.fontSize)!==-1)z=p.fontSize;d.setAttribute('data-theme',t);d.setAttribute('data-reading-font',f);d.setAttribute('data-font-size',z);var m={highContrast:'high-contrast',dyslexicFont:'dyslexic-font',reducedMotion:'reduced-motion',bionicReading:'bionic-reading',focusMode:'focus-mode',largeCursor:'large-cursor',readingRuler:'reading-ruler-active'};Object.keys(m).forEach(function(k){d.classList.toggle(m[k],p[k]===true)});if(['protanopia','deuteranopia','tritanopia','achromatopsia'].indexOf(p.colorBlindness)!==-1)d.classList.add(p.colorBlindness);}catch(e){d.setAttribute('data-theme','dark');}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const tCommon = await getTranslations('common');

  return (
    <html lang={locale} data-preview={process.env.VERCEL_ENV === 'preview' ? 'true' : 'false'} data-theme="dark" className={`h-full ${headingFont.variable} ${bodyFont.variable} ${jetbrainsMono.variable} ${lexendFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <style dangerouslySetInnerHTML={{__html: `
          html,body { margin:0; background-color:var(--ef-surface,#12161c); color:var(--ef-fg-3,#cbd5e1); color-scheme:dark; }
          html[data-theme="dark"] { --ef-surface:#12161c; }
          html[data-theme="light"] { --ef-surface:#f3f5f7; --ef-fg-3:#334155; color-scheme:light; }
          html[data-theme="sepia"] { --ef-surface:#f3ead7; --ef-fg-3:#4a3c2a; color-scheme:light; }
          html.high-contrast[data-theme="dark"] { --ef-surface:#000; --ef-fg-3:#fff; }
          html.high-contrast[data-theme="light"] { --ef-surface:#fff; --ef-fg-3:#000; }
          html.high-contrast[data-theme="sepia"] { --ef-surface:#fff8e7; --ef-fg-3:#000; }
          html[data-theme="light"] body,html[data-theme="sepia"] body { color-scheme:light; }
        `}} />
        {process.env.VERCEL_ENV !== 'preview' && <>
        {/* Google tag (gtag.js) */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-XBFZ4BS7GJ" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}

              // Check existing consent from localStorage
              var savedConsent = null;
              try {
                var item = localStorage.getItem('engelsizforum_cookie_consent_v2');
                if (item) {
                  savedConsent = JSON.parse(item);
                }
              } catch(e) {}

              gtag('consent', 'default', {
                'ad_storage': (savedConsent && savedConsent.marketing) ? 'granted' : 'denied',
                'ad_user_data': (savedConsent && savedConsent.marketing) ? 'granted' : 'denied',
                'ad_personalization': (savedConsent && savedConsent.marketing) ? 'granted' : 'denied',
                'analytics_storage': (savedConsent && savedConsent.analytics) ? 'granted' : 'denied',
                'wait_for_update': 500
              });

              // Google Advanced Consent Mode Enhancements
              gtag('set', 'ads_data_redaction', true);
              gtag('set', 'url_passthrough', true);

              gtag('js', new Date());
              gtag('config', 'G-XBFZ4BS7GJ');
            `,
          }}
        />
        <script
          id="microsoft-clarity-init"
          type="text/javascript"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "zqdfs3tojg");
            `,
          }}
        />
        </>}
        <style dangerouslySetInnerHTML={{ __html: `
          body { background-color: var(--ef-surface, #12161c) !important; color: var(--ef-fg-3, #CBD5E1) !important; margin: 0; }
          .min-h-screen { min-height: 100vh; }
          .bg-background { background-color: var(--ef-surface, #12161c); }
        `}} />
        {process.env.VERCEL_ENV !== 'preview' && <>
          <link rel="preconnect" href="https://vtmozdquvamjeniwhonm.supabase.co" crossOrigin="anonymous" />
          <link rel="dns-prefetch" href="https://vtmozdquvamjeniwhonm.supabase.co" />
        </>}
        {process.env.VERCEL_ENV !== 'preview' && <>
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.clarity.ms" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://www.clarity.ms" />
        </>}
        <link rel="alternate" type="text/plain" title="LLM Rules" href="/llms.txt" />
        <link rel="alternate" type="application/json" title="AI Catalog" href="/ai-catalog.json" />
      </head>
      <body className="bg-background text-foreground overflow-x-hidden min-h-screen flex flex-col font-sans antialiased">
        <noscript>
          <div style={{ padding: '24px', backgroundColor: '#0b0f19', color: '#ffffff', textAlign: 'center', fontSize: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
            {tCommon('noscript')}
          </div>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteStructuredData(locale)) }}
        />
        {/* Google AdSense */}
        {process.env.VERCEL_ENV !== 'preview' && <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1868964903102165"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />}
        <NextIntlClientProvider locale={locale} messages={messages}>
        <SkipNav />
        <AuthProvider readOnly={process.env.VERCEL_ENV === 'preview'}>
          <AccessibilityProvider>
            <WebMCPProvider>
              <div className="flex flex-col min-h-screen">
                <ClassicNavbar />
                {process.env.VERCEL_ENV === 'preview' && <div className="ef-preview-note mx-3 sm:mx-6 mt-2 text-center">{locale === 'en' ? 'Design preview • This deployment may share live data. Avoid testing data-changing operations.' : 'Tasarım önizlemesi • Bu dağıtım canlı verileri paylaşabilir. Veri değiştiren işlemleri test etmeyin.'}</div>}
                <DisabilityObservanceBanner initialTimestamp={Date.now()} />
                <main id="main-content" className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 min-w-0 overflow-x-hidden outline-none" tabIndex={-1}>
                  {children}
                </main>
                <Footer />
              </div>
              {process.env.VERCEL_ENV !== 'preview' && <VisitorTracker />}
              <EngelsizAI enabled={isCopilotEnabled()} />
              <Toaster position="top-right" richColors closeButton />
              <AccessibilityInspector />
              <CookieConsentBanner />
            </WebMCPProvider>
          </AccessibilityProvider>
        </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
