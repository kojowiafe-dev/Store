'use client';

import React, { useState } from 'react';
import { FadeImage } from '@/components/ui/FadeImage';
import { CategoryIcon } from '@/components/ui/CategoryIcon';

interface GalleryImage {
  id: string;
  storage_path: string;
}

interface ListingImageGalleryProps {
  images: GalleryImage[];
  title: string;
  categorySlug: string;
  categoryName: string;
}

export function ListingImageGallery({
  images,
  title,
  categorySlug,
  categoryName,
}: ListingImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentImage = images[activeIndex] ?? images[0];

  if (!currentImage) {
    return (
      <div className="relative aspect-[4/5] sm:aspect-square rounded-[28px] overflow-hidden bg-surface-muted border border-line flex flex-col items-center justify-center text-ink-subtle p-6 text-center select-none shadow-card">
        <div className="w-16 h-16 rounded-full bg-surface border border-line flex items-center justify-center mb-3 shadow-2xs">
          <CategoryIcon slug={categorySlug} className="w-6 h-6 text-ink-muted" />
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {categoryName}
        </span>
        <span className="text-[11px] text-ink-subtle mt-1 font-normal">
          No photo uploaded by seller
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] sm:aspect-square rounded-[28px] overflow-hidden bg-surface-sunken border border-line shadow-card">
        <FadeImage
          key={currentImage.id}
          src={currentImage.storage_path}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, 55vw"
          className="object-cover"
          priority
        />
      </div>

      {images.length > 1 && (
        <div className="flex items-center gap-2.5">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`relative w-16 h-16 rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer ${
                idx === activeIndex
                  ? 'border-ink ring-2 ring-ink/20 scale-[1.02]'
                  : 'border-line opacity-70 hover:opacity-100'
              }`}
            >
              <FadeImage
                src={img.storage_path}
                alt={`${title} thumbnail ${idx + 1}`}
                fill
                sizes="56px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

