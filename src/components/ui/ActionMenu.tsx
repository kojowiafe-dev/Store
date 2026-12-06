'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ActionMenuItem {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect?: () => void;
  href?: string;
  external?: boolean;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

/**
 * "⋯" overflow menu for secondary row actions, so each row shows one primary
 * action instead of a wall of buttons. Keyboard: Enter/Space opens, arrow keys
 * move, Escape closes and returns focus to the trigger.
 */
export function ActionMenu({
  items,
  label = 'More actions',
  align = 'right',
}: {
  items: ActionMenuItem[];
  label?: string;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    // Move focus into the menu so arrow keys work straight away.
    rootRef.current
      ?.querySelector<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])'
      )
      ?.focus();
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const entries = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])'
      )
    );
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      entries[(index + 1) % entries.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      entries[(index - 1 + entries.length) % entries.length]?.focus();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  const itemClass = (item: ActionMenuItem) =>
    cn(
      'flex w-full items-center gap-2 px-3 py-2 text-left text-sm rounded-lg transition-colors outline-none',
      item.disabled && 'opacity-50 pointer-events-none',
      item.tone === 'danger'
        ? 'text-rose-700 dark:text-rose-300 hover:bg-rose-50 focus:bg-rose-50 dark:hover:bg-rose-400/10 dark:focus:bg-rose-400/10'
        : 'text-ink hover:bg-surface-muted focus:bg-surface-muted'
    );

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line/80 text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          className={cn(
            'absolute z-40 mt-1.5 min-w-[11rem] rounded-xl border border-line bg-surface p-1 shadow-card',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                {Icon && <Icon className="h-4 w-4 shrink-0 opacity-80" />}
                <span>{item.label}</span>
              </>
            );
            if (item.href) {
              return item.external ? (
                <a
                  key={item.label}
                  role="menuitem"
                  tabIndex={-1}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={item.disabled || undefined}
                  onClick={() => close(false)}
                  className={itemClass(item)}
                >
                  {content}
                </a>
              ) : (
                <Link
                  key={item.label}
                  role="menuitem"
                  tabIndex={-1}
                  href={item.href}
                  aria-disabled={item.disabled || undefined}
                  onClick={() => close(false)}
                  className={itemClass(item)}
                >
                  {content}
                </Link>
              );
            }
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled || undefined}
                onClick={() => {
                  close();
                  item.onSelect?.();
                }}
                className={itemClass(item)}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
