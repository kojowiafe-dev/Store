# Campus Store brand: the Split Pin

> Decided 2026-12-15. The name stays **Campus Store**; the logo is the **Split Pin**.
> (An earlier mark, the "Chat C", was dropped on 2026-12-15: a green C shaped
> like a chat bubble looked too close to Chowdeck's logo.)

## The idea

A map pin: everything on Campus Store is on campus, close by and easy to find.
The pin is split down the middle into two colours, the two sides of every sale
(the buyer and the seller), meeting at one place. The hole in the middle keeps
it light, so it still reads at 16 px.

A plain pin is common (maps, delivery apps), so the split is what makes it
ours. Keep it: never draw the pin in one flat colour, except in single-colour
print, where white with a 60% white right half is allowed.

## The three forms, and where each one goes

| Form | Looks like | Use it for | In the code |
|---|---|---|---|
| **Mark** | the Split Pin on its own | small or square places: favicon, app and home-screen icons, profile pictures, the admin console | `BrandMark` in `src/components/ui/BrandMark.tsx` |
| **Mark + name** | the pin beside live text "campus store" | the site header, where the logo is small and the name must be readable | header in `src/app/layout.tsx` |
| **Pin-o wordmark** | "campus st●re", the pin as the "o" | big moments where the name stands alone: footer, video end cards, social banners | `BrandWordmark` (SVG files in `public/brand/`) |

One rule: **never put the pin-o wordmark beside the mark.** Two pins next to
each other repeat the idea and look like a mistake.

## Colours

| Token | Light mode | Dark mode | Used for |
|---|---|---|---|
| `accent` | `#0F7A5A` Campus Green | `#34D399` | the left half of the pin |
| `brand-dot` | `#6EE7B7` Mint | `#EEECE7` warm white | the right half of the pin |
| App icon gradient | `#1DB386` → `#0B5E45` | flat `#0B2B22` | icons only (white and mint pin on top) |

Both are CSS variables in `src/app/globals.css`, exposed to Tailwind as
`fill-accent` and `fill-brand-dot`, so the mark follows light and dark mode
on its own. (Indigo `#3B2FD9` + sun `#FFC53D` was the other colour scheme
considered; changing to it would mean changing `--accent` across the app.)

## Files

- `src/app/icon.svg`: the browser-tab icon. Next.js turns this file into the
  `<link rel="icon">` tag for you (the file name is the convention).
- `src/app/apple-icon.png`: the iPhone home-screen icon (180 px, square corners;
  iOS rounds them itself).
- `public/brand/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: listed in
  `src/app/manifest.ts` for "Add to Home Screen" on Android. The maskable icon
  has extra margin, so Android can crop it to a circle without cutting the pin.
- `public/brand/pin.svg`: the mark on its own, for anywhere outside the app.
- `public/brand/wordmark-light.svg`, `wordmark-dark.svg`: the pin-o wordmark.
  The letters are converted to shapes, so it looks the same on any device, even
  without the font.
- `public/brand/email-logo.png`: the header image in the sign-up and password
  emails (`supabase/templates/*.html`), loaded from `{{ .SiteURL }}`.

All of these were generated together from one script (kept with the video files,
outside this repo), so they match exactly. The full export set (every size,
light and dark) is kept outside the repo by the founder.

## Lettering

The wordmark is Bricolage Grotesque, weight 800, at its display size, set
lowercase with slightly tight spacing. The site header uses the same font live
(`font-display font-extrabold tracking-[-0.035em]`).
