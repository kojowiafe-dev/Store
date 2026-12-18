'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

/** The admin console has its own full-height layout (AdminShell); the login page keeps the site's. */
export function isAdminConsolePath(pathname: string): boolean {
  return pathname.startsWith('/admin') && !pathname.startsWith('/admin/login');
}

/**
 * Marketing pages that draw their own full-width sections (edge-to-edge
 * colour bands). They keep the site header and footer but skip the centred
 * content column.
 */
const FULL_BLEED_PATHS = new Set(['/about-v1']);

export function isFullBleedPath(pathname: string): boolean {
  return FULL_BLEED_PATHS.has(pathname);
}

/**
 * Pages that bring their own header and footer as well (e.g. /about):
 * no site chrome at all.
 */
const BARE_PATHS = new Set(['/about']);

export function isBarePath(pathname: string): boolean {
  return BARE_PATHS.has(pathname);
}

/**
 * Wraps every page in the public site chrome (header, centred content column,
 * footer), except the admin console, which renders edge to edge.
 * The header and footer are server-rendered and passed in as props.
 */
export function SiteFrame({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '/';

  if (isAdminConsolePath(pathname)) {
    return <div className="flex-1 min-w-0 flex flex-col">{children}</div>;
  }

  if (isBarePath(pathname)) {
    return <main className="flex-1 w-full min-w-0">{children}</main>;
  }

  if (isFullBleedPath(pathname)) {
    return (
      <>
        {header}
        <main className="flex-1 w-full min-w-0">{children}</main>
        {footer}
      </>
    );
  }

  return (
    <>
      {header}
      <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {children}
      </main>
      {footer}
    </>
  );
}
