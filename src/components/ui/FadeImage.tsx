'use client';

import React, { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { cn } from '@/lib/utils';

/**
 * next/image with a shimmer placeholder that fades the photo in once decoded.
 * Intended for `fill` images inside a positioned container.
 */
export function FadeImage({ className, onLoad, alt, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && <span aria-hidden className="img-well absolute inset-0" />}
      <Image
        {...props}
        alt={alt}
        data-loaded={loaded}
        className={cn('img-fade', className)}
        onLoad={(event) => {
          setLoaded(true);
          onLoad?.(event);
        }}
      />
    </>
  );
}
