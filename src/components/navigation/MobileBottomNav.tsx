'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Store, PlusCircle, Megaphone } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileBottomNavProps {
  isAuthenticated?: boolean;
}

export function MobileBottomNav({ isAuthenticated = false }: MobileBottomNavProps) {
  const pathname = usePathname();

  // Hide mobile bottom bar on product detail pages to give priority to the sticky WhatsApp CTA
  if (pathname.startsWith('/listings/')) {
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
          label: 'My Store',
          href: '/seller',
          icon: Store,
          isActive: pathname === '/seller' || pathname === '/seller/profile',
        },
        {
          label: 'Promote',
          href: '/seller/promote',
          icon: Megaphone,
          isActive: pathname === '/seller/promote',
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
          label: 'Advertise',
          href: '/seller/promote',
          icon: Megaphone,
          isActive: pathname === '/seller/promote',
        },
        {
          label: 'Seller Portal',
          href: '/seller',
          icon: Store,
          isActive:
            pathname.startsWith('/seller') && pathname !== '/seller/promote',
        },
      ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pointer-events-none"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center justify-around max-w-sm mx-auto bg-[#141413]/92 text-white backdrop-blur-xl border border-white/10 rounded-full px-2.5 py-1.5 shadow-glass">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-full transition-all duration-200 select-none active:scale-95',
                item.isActive
                  ? 'bg-white text-[#141413] font-semibold shadow-sm'
                  : 'text-white/70 hover:text-white font-medium'
              )}
            >
              <Icon
                className={cn(
                  'w-4 h-4 shrink-0 transition-transform duration-200',
                  item.isActive ? 'text-[#141413]' : 'text-white/70'
                )}
                strokeWidth={item.isActive ? 2.1 : 1.75}
              />
              <span className="text-[11px] tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
