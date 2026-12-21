# PRINTPRO3D storefront design system

The storefront uses a quiet, industrial look: warm off-white surfaces, near-black type, one orange accent, and photos and the 3D hero carrying the colour. Everything is defined in `src/style.css` under `.storefront`, so the admin area keeps its own styling.

## Principles

1. **Products first.** Chrome stays neutral so photos, prices and stock status are what you notice.
2. **One accent.** Orange `#FF5700` marks the primary purchase action (Buy now), active navigation, counts and small markers. It is never used for decoration or large fills.
3. **Honest copy.** No invented reviews, stats, delivery times or print prices. Store facts come from `src/lib/store-config.ts` and the catalogue.
4. **Motion only answers the user.** Hover, open and confirm transitions run 150–250 ms. The only ambient motion is the hero robot, which loads after the first interaction, pauses off-screen and respects reduced motion.
5. **Plain structure.** Hairline borders and a 6/10/14 px radius scale. Shadows appear only on overlays (dialogs, drawers, menus).

## Colour tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F7F7F5` | `#0E0E0E` | Page background |
| `--surface` | `#FFFFFF` | `#171717` | Cards, panels, inputs |
| `--surface-2` | `#EFEFEC` | `#202020` | Hover fills, chips, skeletons |
| `--ink` | `#111111` | `#F2F2F0` | Primary text, primary buttons |
| `--ink-2` | `#2B2B2B` | `#D9D9D6` | Body copy in lists |
| `--muted` | `#686868` | `#A3A3A0` | Secondary text, labels |
| `--line` / `--line-strong` | `#E7E7E7` / `#D4D4D0` | `#2A2A2A` / `#3A3A3A` | Borders, dividers |
| `--accent` | `#FF5700` | `#FF5700` | Buy now, active marks, badges |
| `--accent-ink` | `#B83F00` | `#FF7A33` | Orange text (AA contrast) |
| `--dark` | `#101010` | `#070707` | Announcement bar, footer, custom print section |
| `--success` / `--danger` | `#1D7A3E` / `#C0262D` | `#5FD08A` / `#FF6B6B` | Stock and validation states |

The dark theme (`printpro3d_theme` = `dark`) swaps the tokens on `.storefront.dark-theme`, so components need no dark-specific code.

## Typography

- **Family:** Geist Variable, self-hosted through `@fontsource-variable/geist` (no third-party font request), with a system-ui fallback.
- **Scale:**
  - `.t-display`: hero, clamp(2.6rem, 6.4vw, 5.6rem), weight 600, tracking −0.045em
  - `.t-h1`: page titles
  - `.t-h2`: section titles
  - `.t-h3`: card and panel titles
  - `.t-lead`: intro paragraphs
  - `.t-small`, `.t-label`: metadata
- **Prices** use `.tabular` (tabular numerals) and are always formatted with `formatLKR()` as `Rs. 1,550`.
- **Case:** sentence case everywhere. No all-caps labels.

## Layout

- `.wrap`: max width 1360 px, with fluid gutters from 16 px on phones to 40 px on desktop.
- **Product grids:** 2 columns on phones, 3 on tablet and small desktop (with the filter sidebar), 4 at full width.
- **Section rhythm:** 72–120 px between homepage sections. Each section has a title and an optional "see all" link on one baseline.
- **Sticky elements:**
  - Header (64 / 72 px).
  - Product page buy panel on desktop.
  - Purchase dock on mobile product and cart pages. It sets `--dock` so the help button moves above it.

## Components

| Component | File | Notes |
| --- | --- | --- |
| Buttons | `style.css` `.btn` | Variants: `btn-ink` (primary), `btn-accent` (Buy now), `btn-line`, `btn-ghost`, plus `on-dark`. Sizes: `btn-sm` (40 px), default (46 px), `btn-lg` (52 px). |
| Product card | `components/ProductCard.vue` | Photo, badge or sold out, wishlist, quick view, category, title, price, live stock, bulk note, Add / Buy now. Products with colours route to the colour picker. |
| Quick view | `components/QuickView.vue` + `composables/useQuickView.ts` | One global `<dialog>`. Gallery, colour, quantity, add / buy, compare. |
| Search | `components/SearchBox.vue` | Accessible combobox with product suggestions; Enter opens `/products?q=`. |
| Stock status | `components/StockStatus.vue` | In stock, "Only N left" (1–5) or Sold out, from live `/api/stock`. |
| STL quote | `components/StlQuote.vue` | Local STL preview (`StlViewer.vue`), material, colour, infill, quantity and notes. Sends a WhatsApp quote request with no price or weight estimate. |
| Hero robot | `components/HeroRobot.vue` + `lib/hero-robot.ts` | Poster image first. Three.js loads on first interaction, renders an original printed robot and pauses off-screen or in hidden tabs. Reduced motion renders static frames. |
| Responsive image | `components/ProductImage.vue` | WebP `srcset` (480 / 960 w) from `src/data/image-variants.json`. Falls back to the original, then to `image-unavailable.svg`. |
| Drawers and dialogs | `style.css` `dialog`, `.drawer` | Native `<dialog>` for the mobile menu, filters and quick view. Focus is trapped by the browser; Esc closes. |

## Accessibility

- Skip link to `#main`. Visible 2 px focus rings. All controls are at least 40 px tall (24 px minimum on inline links).
- Form errors use `aria-invalid`, are linked through `aria-describedby`, and focus moves to the first error.
- Stock counts and the result count use `aria-live`.
- Lighthouse accessibility is 100 on the home, listing, product, cart, checkout and custom print pages.

## Images

Run `node scripts/optimize-images.mjs` after adding product photos. It writes 480 and 960 px WebP files to `public/img/` and updates `src/data/image-variants.json`. The originals stay in `public/products/` for SEO and structured data.
