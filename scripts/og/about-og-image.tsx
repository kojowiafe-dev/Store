import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/*
 * Design source for the /about link preview: the picture WhatsApp, LinkedIn,
 * X and others show when someone shares the link.
 *
 * Why it isn't served live: Next could render this file on each request
 * (as app/.../opengraph-image.tsx), but the result is a ~390 KB PNG, and
 * WhatsApp, our main channel, skips previews over ~300 KB. So we render it
 * once and ship a ~120 KB JPEG (src/app/(public)/about/opengraph-image.jpg),
 * which Next serves and links in the og:image tags the same way.
 * To change it: edit this file, then run `node scripts/og/render-about-og.mjs`.
 *
 * ImageResponse draws JSX to a PNG with a small layout engine (Satori):
 * flexbox only (every element with children needs display: flex), inline
 * styles, no Tailwind. Fonts must be TTF/OTF/WOFF (not WOFF2), so the brand
 * fonts live as TTF in assets/og-fonts/. Everything is read once at module
 * scope because it never changes between requests.
 */

export const alt =
  'Campus Store: the group chat is not a store, bestie. Every student seller at UG Legon, in one search.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const root = process.cwd();
const [bricolage, bricolageExt, serif, jakarta, perfume, sneakers, braids, wordmarkSvg] = await Promise.all([
  readFile(join(root, 'assets/og-fonts/BricolageGrotesque-ExtraBold.ttf')),
  // Latin Extended subset: carries the cedi sign (₵), missing from basic Latin.
  readFile(join(root, 'assets/og-fonts/BricolageGrotesque-ExtraBold-ext.ttf')),
  readFile(join(root, 'assets/og-fonts/InstrumentSerif-Italic.ttf')),
  readFile(join(root, 'assets/og-fonts/PlusJakartaSans-Bold.ttf')),
  readFile(join(root, 'public/images/about/perfume.jpg'), 'base64'),
  readFile(join(root, 'public/images/about/sneakers.jpg'), 'base64'),
  readFile(join(root, 'public/images/about/braids.jpg'), 'base64'),
  // The official pin-o wordmark ("campus st●re"), letters already outlined.
  readFile(join(root, 'public/brand/wordmark-light.svg'), 'utf8'),
]);
const jpg = (b64: string) => `data:image/jpeg;base64,${b64}`;

const INK = '#141413';
const FOREST = '#062A20';

// Recolour the wordmark for the mint background: ink letters become forest
// (to match the headline), and the pin's mint half becomes white so it
// doesn't vanish into the mint. The green half stays brand green.
// See docs/BRAND.md: social banners use the pin-o wordmark, never pin + name.
const WORDMARK_RATIO = 612.4 / 108; // the SVG's viewBox width / height
const wordmark = `data:image/svg+xml;base64,${Buffer.from(
  wordmarkSvg.replaceAll('#141413', FOREST).replaceAll('#6EE7B7', '#FFFFFF'),
).toString('base64')}`;

function Photo({ src, style }: { src: string; style: React.CSSProperties }) {
  return (
    <div
      style={{
        position: 'absolute',
        display: 'flex',
        borderRadius: 26,
        border: `4px solid ${INK}`,
        boxShadow: `8px 8px 0 ${INK}`,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- this draws a PNG with Satori, not a web page */}
      <img src={src} alt="" width="100%" height="100%" style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
    </div>
  );
}

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: 'linear-gradient(135deg, #8FF0C7 0%, #6EE7B7 55%, #B9EFA0 100%)',
          fontFamily: 'Jakarta',
          color: FOREST,
        }}
      >
        {/* left: the words */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '58px 0 52px 64px', width: 700 }}>
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              alignItems: 'center',
              gap: 10,
              padding: '9px 18px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.6)',
              fontSize: 19,
              letterSpacing: 2.5,
              textTransform: 'uppercase',
            }}
          >
            <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 999, background: '#0B5C44' }} />
            built by students at UG Legon
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              marginTop: 28,
              fontFamily: 'Bricolage, BricolageExt',
              fontSize: 84,
              lineHeight: 0.92,
              letterSpacing: -3.5,
            }}
          >
            <span>the group chat is not a store,&nbsp;</span>
            <span style={{ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 100, letterSpacing: -1, color: '#0B5C44' }}>bestie.</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26, fontSize: 28, lineHeight: 1.3, color: 'rgba(6,42,32,0.82)' }}>
            <span>Every student seller at UG Legon,</span>
            <span>in one search.</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 'auto' }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori draws plain <img> */}
            <img src={wordmark} alt="campus store" height={46} width={Math.round(46 * WORDMARK_RATIO)} />
            <span style={{ fontSize: 22, color: 'rgba(6,42,32,0.7)' }}>store-src-dun.vercel.app</span>
          </div>
        </div>

        {/* right: the collage */}
        <Photo src={jpg(perfume)} style={{ left: 770, top: 50, width: 230, height: 288, transform: 'rotate(-6deg)' }} />
        <Photo src={jpg(sneakers)} style={{ left: 940, top: 150, width: 210, height: 210, transform: 'rotate(7deg)' }} />
        <Photo src={jpg(braids)} style={{ left: 800, top: 360, width: 280, height: 190, transform: 'rotate(-3deg)' }} />

        <div
          style={{
            position: 'absolute',
            left: 735,
            top: 300,
            display: 'flex',
            padding: '12px 22px',
            borderRadius: 999,
            border: `4px solid ${INK}`,
            boxShadow: `5px 5px 0 ${INK}`,
            background: '#FFC857',
            color: INK,
            fontFamily: 'Bricolage, BricolageExt',
            fontSize: 28,
            transform: 'rotate(-10deg)',
          }}
        >
          ₵0 fees
        </div>
        <div
          style={{
            position: 'absolute',
            left: 1010,
            top: 420,
            display: 'flex',
            padding: '12px 22px',
            borderRadius: 999,
            border: `4px solid ${INK}`,
            boxShadow: `5px 5px 0 ${INK}`,
            background: INK,
            color: '#FFFFFF',
            fontFamily: 'Bricolage, BricolageExt',
            fontSize: 28,
            transform: 'rotate(8deg)',
          }}
        >
          no cap
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Bricolage', data: bricolage, style: 'normal', weight: 800 },
        // Its own name: two fonts registered under one name aren't both searched.
        { name: 'BricolageExt', data: bricolageExt, style: 'normal', weight: 800 },
        { name: 'Serif', data: serif, style: 'italic', weight: 400 },
        { name: 'Jakarta', data: jakarta, style: 'normal', weight: 700 },
      ],
    },
  );
}
