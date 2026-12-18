'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Store, PlusCircle, Megaphone, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isBarePath } from '@/components/navigation/SiteFrame';

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
  adsEnabled?: boolean;
}

export function MobileBottomNav({
  isAuthenticated = false,
  adsEnabled = false,
}: MobileBottomNavProps) {
  const pathname = usePathname();

  // Hide mobile bottom bar on focused auth/checkout-like and admin flows
  if (
    pathname.startsWith('/listings/') ||
    pathname.startsWith('/seller/login') ||
    pathname.startsWith('/seller/register') ||
    pathname.startsWith('/seller/reset-password') ||
    pathname.startsWith('/admin') ||
    // Pages with their own header and footer (no app chrome)
    isBarePath(pathname)
  ) {
    return null;
  }

  const navItems = isAuthenticated
    ? [
        {
          label: 'Explore',
          href: '/',
          icon: Compass,
          isActive: pathname === '/',
        },
        {
          label: 'Stores',
          href: '/stores',
          icon: ShoppingBag,
          isActive: pathname === '/stores' || pathname.startsWith('/store/'),
        },
        {
          label: 'My Store',
          href: '/seller',
          icon: Store,
          isActive: pathname === '/seller' || pathname === '/seller/profile',
        },
        {
          label: 'Post Item',
          href: '/seller/listings/new',
          icon: PlusCircle,
          isActive: pathname === '/seller/listings/new',
        },
      ]
    : [
        {
          label: 'Explore',
          href: '/',
          icon: Compass,
          isActive: pathname === '/',
        },
        {
          label: 'Stores',
          href: '/stores',
          icon: ShoppingBag,
          isActive: pathname === '/stores' || pathname.startsWith('/store/'),
        },
        ...(adsEnabled
          ? [
              {
                label: 'Advertise',
                href: '/seller/promote',
                icon: Megaphone,
                isActive: pathname === '/seller/promote',
              },
            ]
          : []),
        {
          label: 'Sell',
          href: '/seller',
          icon: Store,
          isActive:
            pathname.startsWith('/seller') && pathname !== '/seller/promote',
        },
      ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pointer-events-none"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center justify-between gap-1 max-w-sm mx-auto bg-night text-white border border-white/15 rounded-full px-2 py-1.5 shadow-[0_12px_32px_rgba(20,20,19,0.28)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-1 min-w-0 items-center justify-center gap-1 py-2 px-2.5 rounded-full transition-all duration-200 select-none active:scale-95',
                item.isActive
                  ? 'bg-white dark:bg-ink text-night font-semibold shadow-sm'
                  : 'text-white/80 hover:text-white font-medium'
              )}
            >
              <Icon
                className={cn(
                  'w-4 h-4 shrink-0 transition-transform duration-200',
                  item.isActive ? 'text-night' : 'text-white/80'
                )}
                strokeWidth={item.isActive ? 2.1 : 1.75}
              />
              <span className="text-[11px] tracking-tight truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
