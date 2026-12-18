# Fonts for generated images

TTF copies of the brand fonts for `next/og` (`ImageResponse`). Two things
its font reader can't handle, fixed with fontTools from the WOFF2 files in
`motion-design/assets/fonts/` (Google Fonts downloads):

1. WOFF2 compression: saved as plain TTF.
2. Variable fonts (one file holding every weight): Bricolage and Plus
   Jakarta come that way and crash the renderer, so each is frozen to the
   one weight we use (`fontTools.varLib.instancer`, wght 800 / 700).

- Bricolage Grotesque ExtraBold (Latin + Latin Extended, for the ₵ sign)
- Instrument Serif Italic
- Plus Jakarta Sans Bold

All three are under the SIL Open Font License 1.1, which allows bundling
and redistributing them with the app.

Used by `scripts/og/about-og-image.tsx`, which renders the /about link
preview (`node scripts/og/render-about-og.mjs`).
