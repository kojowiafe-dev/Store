import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Plus_Jakarta_Sans, Bricolage_Grotesque, Instrument_Serif } from 'next/font/google';
import { Store, Plus, Megaphone, ShieldCheck } from 'lucide-react';
import { MobileBottomNav } from '@/components/navigation/MobileBottomNav';
import { ToastProvider } from '@/components/ui/Toast';
import { getCurrentViewer } from '@/lib/viewer';
import { getSiteUrl, PLATFORM_NAME } from '@/lib/constants';
import { buildAdminAdWhatsAppUrl } from '@/lib/whatsapp';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: '400',
  style: ['normal', 'italic'],
});

const DEFAULT_TITLE = 'Campus Store — University of Ghana Discovery';
const DEFAULT_DESCRIPTION =
  'Discover products and services sold by students across University of Ghana halls. Direct WhatsApp contact, zero middlemen.';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${PLATFORM_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: PLATFORM_NAME,
  openGraph: {
    type: 'website',
    siteName: PLATFORM_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    locale: 'en_GH',
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: PLATFORM_NAME,
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#141413',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await getCurrentViewer();
  const adminAdWhatsAppUrl = buildAdminAdWhatsAppUrl({
    storeName: viewer.seller?.store_name,
    storefrontSlug: viewer.seller?.storefront_slug,
  });

  return (
    <html lang="en" className={`${plusJakarta.variable} ${bricolage.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#141413] antialiased font-sans selection:bg-[#141413]/10 selection:text-[#141413] pb-24 sm:pb-0 overflow-x-clip">
        <ToastProvider>
          {/* Warm Frosted Editorial Header */}
          <header className="sticky top-0 z-30 bg-[#F6F4EF]/85 backdrop-blur-xl border-b border-[#E7E3DA]/80 px-4 sm:px-6 lg:px-8 py-3 overflow-x-clip">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-3 min-w-0">
              <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group">
                <span className="relative w-8 h-8 rounded-xl bg-[#141413] text-white flex items-center justify-center font-display font-bold text-xs tracking-tight shadow-xs group-hover:scale-105 transition-transform duration-200">
                  CS
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#F6F4EF]" />
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#141413]">
                    Campus<span className="font-normal text-[#57534E]">Store</span>
                  </span>
                  <span className="hidden md:inline-flex text-[11px] uppercase tracking-wider font-semibold bg-white text-[#57534E] px-2.5 py-0.5 rounded-full border border-[#E7E3DA] shadow-2xs">
                    UG Legon &middot; Campus
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <Link
                  href="/stores"
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#141413] px-3 py-1.5 rounded-full hover:bg-white/70 transition-all duration-200 shrink-0"
                >
                  <span>Stores</span>
                </Link>
                {viewer.isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 bg-amber-100/80 hover:bg-amber-100 border border-amber-200 px-2.5 sm:px-3 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                )}

                {viewer.isAuthenticated ? (
                  <>
                    <Link
                      href="/seller/promote"
                      className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 px-3 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>Promote</span>
                    </Link>
                    <Link
                      href="/seller"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] px-2.5 sm:px-3.5 py-1.5 rounded-full border border-[#E7E3DA] bg-white hover:bg-[#EFECE4]/60 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] max-w-[105px] sm:max-w-[190px] shadow-2xs"
                    >
                      <Store className="w-3.5 h-3.5 text-[#141413] shrink-0" />
                      <span className="truncate">
                        {viewer.seller?.store_name ?? 'My Storefront'}
                      </span>
                    </Link>
                    <Link
                      href="/seller/listings/new"
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-[#141413] hover:bg-[#2A2926] text-white px-3 sm:px-4 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] shadow-xs shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Post</span>
                      <span className="hidden sm:inline">Post Item</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/seller/promote"
                      className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#141413] px-3 py-1.5 rounded-full hover:bg-white/70 transition-all duration-200"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>Advertise</span>
                    </Link>
                    <Link
                      href="/seller/login"
                      className="text-xs font-medium text-[#141413] px-3 sm:px-3.5 py-1.5 rounded-full border border-[#E7E3DA] bg-white hover:bg-[#EFECE4]/60 transition-all duration-200 active:scale-[0.97] shadow-2xs whitespace-nowrap shrink-0"
                    >
                      <span className="hidden sm:inline">Seller </span>Login
                    </Link>
                    <Link
                      href="/seller/register"
                      className="text-xs font-semibold bg-[#141413] hover:bg-[#2A2926] text-white px-3 sm:px-4 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] shadow-xs whitespace-nowrap shrink-0"
                    >
                      <span className="hidden sm:inline">Start </span>Selling
                    </Link>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
            {children}
          </main>

          {/* Warm Editorial Footer */}
          <footer className="bg-white/80 backdrop-blur-sm border-t border-[#E7E3DA] py-8 px-4 sm:px-6 lg:px-8 text-xs text-[#57534E]">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="space-y-1">
                <p className="font-display font-bold text-sm text-[#141413]">
                  Campus Store &middot; University of Ghana, Legon
                </p>
                <p className="text-[#8A847A] text-[11px] leading-relaxed font-normal">
                  Direct peer-to-peer discovery on WhatsApp. Inspect all items before paying.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-[11px] text-[#57534E] font-normal">
                <span>University of Ghana &middot; Campus Marketplace</span>
                <span>&bull;</span>
                <Link
                  href="/stores"
                  className="text-[#141413] font-medium hover:underline transition-colors"
                >
                  All Storefronts
                </Link>
                <span>&bull;</span>
                <Link
                  href="/seller/promote"
                  className="text-[#141413] font-medium hover:underline transition-colors"
                >
                  Advertise &amp; Boost Sales
                </Link>
                <span>&bull;</span>
                <a
                  href={adminAdWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0F7A5A] font-medium hover:underline transition-colors"
                >
                  Contact Admin for Ads
                </a>
                {viewer.isAdmin && (
                  <>
                    <span>&bull;</span>
                    <Link
                      href="/admin"
                      className="text-amber-800 font-medium hover:underline transition-colors"
                    >
                      Admin Console
                    </Link>
                  </>
                )}
              </div>
            </div>
          </footer>

          {/* Dedicated Mobile Bottom Bar */}
          <MobileBottomNav isAuthenticated={viewer.isAuthenticated} />
        </ToastProvider>
      </body>
    </html>
  );
}
