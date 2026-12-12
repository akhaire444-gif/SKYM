# SKYM TECH SOLUTIONS — Design System

Derived from the SKYM logo (catalogue p. 1), the §2 engineering aesthetic direction, and the Stitch MCP design system (`assets/13342744515083237757`, project `9222795715055490736`).

## 1. Visual Direction & Anti-Patterns
- **Tone**: Precise, engineered, trustworthy industrial B2B catalogue — not a SaaS marketing site.
- **Audience**: Indian industrial buyers, procurement officers, OEM engineers, and plant maintenance engineers browsing on both desktop workstations and shop-floor mobile phones.
- **Layout Motifs**: Strong 12-column grid (`1360px` max container), asymmetric blueprint hero with subtle technical grid lines and dimension ticks, `1px` hairline dividers instead of heavy shadows, and spec tables as the hero of product detail pages.
- **Explicit Anti-Patterns**:
  - No purple/blue gradients or glassmorphism.
  - No emoji icons (crisp 1.5px stroke SVG icons only).
  - No identical rounded SaaS cards with soft drop shadows.
  - No fake stats, invented SKU counts, safety-factor formulas, client logos, testimonials, or unverified claims.
  - No online checkout / prices on public pages (`"Price on request"` everywhere).

## 2. Colour Tokens (Sampled from SKYM Logo)
| Token | Hex | Role |
| --- | --- | --- |
| `navy` (`primary`) | `#07223F` | Brand navy: hero canvas, table headers, admin sidebar, top utility bar |
| `navy-800` | `#0A315B` | Interactive navy hover / focus accent |
| `orange` (`accent`) | `#EE682B` | **Primary action ONLY**: `Add to Quote`, `Submit Request for Quote`, `Browse Catalogue`, `Send / Share` |
| `orange-600` | `#D6551C` | Primary CTA hover state |
| `orange-700` | `#BA4512` | Primary CTA active state |
| `canvas` | `#F5F4F0` | Warm industrial paper-grey page background |
| `canvas-well` | `#ECEAE4` | Secondary inset surface / spec legend strip |
| `canvas-surface` | `#FFFFFF` | Product cards, spec tables, form containers |
| `rule` | `#D8D5CD` | Default `1px` hairline border and zebra-free table row rule |
| `ink` | `#0E1726` | Primary body and heading text |
| `ink-muted` | `#4A5568` | Secondary labels, descriptions, metadata |
| `status-danger` | `#B91C1C` | Error validation only (red used sparingly on UI; product red appears only in real photos) |

## 3. Typography (Self-Hosted via `next/font/google`)
- **Display / Headings**: `Space Grotesk` (`600`, `700`)
- **Body / UI Copy**: `IBM Plex Sans` (`400`, `500`, `600`, `700`)
- **Tabular Numerals & Technical Data**: `JetBrains Mono` (`400`, `500`, `600`) with `font-variant-numeric: tabular-nums lining-nums` on all model codes, dimensions (`mm`), load capacities (`kg`), and quotation INR amounts.

| Scale Token | Size / Line-Height | Tracking | Usage |
| --- | --- | --- | --- |
| `display-hero` | `42px / 48px` (`2.625rem / 1.14`) | `-0.02em` | Hero H1 |
| `headline-lg` | `28px / 34px` (`1.75rem / 1.21`) | `-0.015em` | Page H1 / Section headers |
| `headline-md` | `20px / 26px` (`1.25rem / 1.30`) | `-0.01em` | Card group & panel headers |
| `headline-sm` | `16px / 23px` (`1rem / 1.45`) | `0` | Product card titles, pillar headings |
| `body-md` | `14px / 21px` (`0.875rem / 1.50`) | `0` | Body copy, form inputs, descriptions |
| `body-sm` | `13px / 18px` (`0.8125rem / 1.40`) | `0` | Table cells, metadata, breadcrumbs |
| `label-mono` | `12px / 16px` (`0.75rem / 1.35`) | `+0.02em` | Eyebrows, unit legends, SKU badges |

## 4. Spacing, Radius & Elevation
- **Container Max Width**: `1360px` (`20px` gutter desktop, `16px` mobile)
- **Section Rhythm**: `56px` desktop, `36px` mobile
- **Radius**: `4px` default (`2px` xs inputs/badges, `4px` cards/buttons, `6px` drawers/modals)
- **Elevation**: Flat hairline (`0 0 0 1px #D8D5CD`) for cards and panels; `0 4px 12px rgba(7, 34, 63, 0.08)` reserved strictly for floating dropdowns and mobile filter drawers.

## 5. Spec Table Standard
- Sticky `#07223F` header (`position: sticky; top: 0`) and sticky first identifier column on mobile horizontal scroll.
- **Zebra-free**: uniform `#FFFFFF` row background separated by `1px solid #D8D5CD` horizontal rules (`hover:bg-[#F5F4F0]`).
- Explicit **column-unit legend** strip above every table (`Dimensions: mm | Load Capacity: kg`).
- Raw `needsVerification` flags surfaced cleanly in admin and as `"as printed in catalogue"` tooltip where applicable (e.g. `300/200` on ZIGMA Spring-Loaded).

## 6. Accessibility & Motion
- **WCAG 2.2 AA**: Minimum `4.5:1` contrast for text, `3:1` for UI borders/focus rings.
- **Focus**: `2px solid #EE682B` with `2px` offset on all interactive controls.
- **Touch Targets**: Minimum `44px × 44px` hit areas on mobile nav, filter chips, quantity steppers, and table actions.
- **Motion**: Functional transitions only (`150ms` ease-out on drawers, hover borders, focus states); wrapped in `@media (prefers-reduced-motion: reduce)` fallbacks.

## 7. Stitch Screen References
Generated in Stitch project `9222795715055490736` (`SKYM Tech Solutions – Industrial Casters & PU Components`):
1. Home (Desktop) — `screens/a5301be73b3d42ab8e2c7257f4494a05`
2. Industrial Catalogue Listing (Desktop) — `screens/0eed1110b9e346da89b49cc01abf0ccd`
3. Product Detail & Spec Table (Desktop) — `screens/2bbb6c05aa084975b1b385d27df4d379`
4. Request for Quote & Enquiry (Desktop) — `screens/3caa1f6d49664401a5f25e99477950aa`
5. Customer My Enquiries (Desktop) — `screens/f1b7fdc235fa497b950f15d9aa167eb0`
6. Admin Dashboard (Desktop) — `screens/1d0e76eed46e47ccab56de5d80ad9559`
7. Admin Product Family & Spec Grid Editor (Desktop) — `screens/426e04bcca8f457aa2a5ca4f12aa7c28`
8. Admin Quotation Builder + Live PDF Preview (Desktop) — `screens/bd8418cce9b346a6aa41afacff4e0f1f`
9. Mobile Industrial Catalogue (390px) — `screens/ce40187689544ab49a360bcf0f9d5f8e`
10. Mobile Product Detail (390px) — `screens/c1a4f7b9fd3349528111fda3bad2b4f2`
11. Mobile Quote List & RFQ (390px) — `screens/2da60ad748494f399a1886f5151ff6b0`
