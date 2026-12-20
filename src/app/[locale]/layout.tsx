import { getMessages, getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import type { Metadata } from "next";
import Script from "next/script";
import { getSiteUrl } from "@/lib/site-url";
import { COMPANY_NAME } from "@/lib/company";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getCurrencySettings } from "@/lib/currency/settings";
import { currencyPreferenceKey, getDefaultCurrency } from "@/lib/currency/config";
import { CurrencyProvider } from "@/components/currency/CurrencyProvider";
import { getPublishedFrPaths } from "@/lib/published-fr-paths";
import { PublishedPathsProvider } from "@/i18n/published-link";
import { NavigationFeedback } from "@/components/store/navigation-feedback";
import "../globals.css";

const baseUrl = getSiteUrl()
const GTM_ID = "GTM-NXZWTBT6"
const GOOGLE_ADS_ID = "AW-18154606166"
const META_PIXEL_ID = "1405506711622457"

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const { locale } = await getLocaleParams(params)
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    metadataBase: new URL(baseUrl),
    title: t('layoutMetaBrand'),
    description:
      t('layoutMetaDescription'),
    alternates: {
      canonical: null,
    },
    keywords: [
      t('layoutMetaManufacturerKeyword'),
      t('layoutMetaGlovesKeyword'),
      t('layoutMetaEquipmentKeyword'),
      t('layoutMetaFactoryKeyword'),
      t('layoutMetaFootwearKeyword'),
      t('layoutMetaWorkwearKeyword'),
      t('layoutMetaBrand'),
    ],
    authors: [{ name: "Laifappe Team" }],
    creator: COMPANY_NAME,
    publisher: COMPANY_NAME,
    openGraph: {
      type: "website",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      url: locale === "fr" ? `${baseUrl}/fr` : baseUrl,
      siteName: "Laifappe",
      title: t('layoutMetaSocialTitle'),
      description:
        t('layoutMetaSocialDescription'),
      images: [
        {
          url: "/og-image-main.webp",
          width: 1200,
          height: 630,
          alt: t('layoutMetaCoverAlt'),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t('layoutMetaTwitterTitle'),
      description: t('layoutMetaTwitterDescription'),
      images: ["/og-image-main.webp"],
    },
    icons: {
      icon: "/favicon.ico",
      shortcut: "/favicon.ico",
      apple: "/favicon.ico",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  }
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const currency = getDefaultCurrency(locale)
  const [settings, paths, messages] = await Promise.all([
    getCurrencySettings(), locale === 'fr' ? getPublishedFrPaths() : null, getMessages({ locale }),
  ])

  return (
    <html lang={locale} data-page-currency={currency} suppressHydrationWarning>
      <body className="antialiased">
        <noscript
          dangerouslySetInnerHTML={{
            __html: `<iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          }}
        />
        <Script id="google-tag-manager" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            (function () {
              var currency = '${currency}', saved;
              try { saved = document.cookie.match(/(?:^|;\\s*)${currencyPreferenceKey}=(USD|EUR)(?:;|$)/)?.[1]; } catch {}
              if (!saved) {
                try { saved = localStorage.getItem('${currencyPreferenceKey}'); } catch {}
              }
              if (saved === 'USD' || saved === 'EUR') currency = saved;
              window.dataLayer.push({page_locale: '${locale}', page_currency: currency});
            })();
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-ads" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ADS_ID}');
          `}
        </Script>
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript
          dangerouslySetInnerHTML={{
            __html: `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1" alt="" />`,
          }}
        />
        {/* Keep Cloudflare's email rewriter from changing React's server-rendered contact links. */}
        <span hidden dangerouslySetInnerHTML={{ __html: '<!--email_off-->' }} />
        <NextIntlClientProvider locale={locale} messages={{
          Common: messages.Common,
          Home: messages.Home,
          Catalog: messages.Catalog,
          Content: messages.Content,
          Static: messages.Static,
          Commerce: messages.Commerce,
        }}>
          <NavigationFeedback />
          <PublishedPathsProvider paths={paths ? [...paths] : null}>
            <CurrencyProvider locale={locale} settings={settings}>{children}</CurrencyProvider>
          </PublishedPathsProvider>
        </NextIntlClientProvider>
        <span hidden dangerouslySetInnerHTML={{ __html: '<!--/email_off-->' }} />
      </body>
    </html>
  );
}
