'use client';

import React, { useTransition } from 'react';
import { MessageCircle } from 'lucide-react';
import { recordContactTap } from '@/actions/listing.actions';
import { cn } from '@/lib/utils';

interface WhatsAppContactButtonProps {
  listingId: string;
  whatsappUrl: string;
  label?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function WhatsAppContactButton({
  listingId,
  whatsappUrl,
  label = 'Chat on WhatsApp',
  className,
  size = 'md',
}: WhatsAppContactButtonProps) {
  const [, startTransition] = useTransition();

  const handleClick = () => {
    startTransition(() => {
      recordContactTap(listingId).catch(() => {});
    });
  };

  const sizeClasses = {
    sm: 'text-xs py-1.5 px-3.5 gap-1.5 rounded-full',
    md: 'text-xs py-2 px-4 gap-2 rounded-full font-medium',
    lg: 'text-sm py-3.5 px-6 gap-2.5 rounded-full font-semibold shadow-sm',
  };

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={cn(
        'inline-flex items-center justify-center font-semibold text-white bg-gradient-to-r from-[#0F8A68] to-[#0B6E52] hover:from-[#0B6E52] hover:to-[#075E54] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-emerald-900/20 active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-[#0F8A68]/30',
        sizeClasses[size],
        className
      )}
    >
      <MessageCircle
        className={size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'}
        strokeWidth={1.85}
      />
      <span>{label}</span>
    </a>
  );
}
