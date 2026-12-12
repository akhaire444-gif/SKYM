# Public Website Design System — "Spec-Sheet Editorial" (`apps/web`)

**Stitch Project ID**: `2892965634294267067`  
**Stitch Design System Asset**: `assets/8495262558594605726`  
**Audience**: Indian industrial buyers, OEM procurement officers, plant maintenance engineers (browsing on desktop and shop-floor mobile devices).

---

## 1. Visual Language & Anti-Patterns

- **Concept**: A precision engineering catalogue translated to the web — calm, paper-light, typographic, and shadow-free.
- **No Drop Shadows / No Glassmorphism**: Hierarchy comes strictly from `1px` hairline rules (`#D6D2C7`), generous margins, flat product plates (`#ECEAE3`), and typographic contrast.
- **Color Discipline**:
  - Warm off-white paper canvas (`#F6F4EF`) and crisp raised paper (`#FBF9F4`)
  - Flat light-grey product plates (`#ECEAE3`) with subtle corner registration ticks for extracted catalogue photos
  - Ink-black primary text (`#11161F`) and slate-grey secondary text (`#4D5663`)
  - Brand Navy (`#07223F`) reserved for display headlines, links, and spec-table column headers
  - Brand Orange (`#EE682B` with `#04162A` dark ink for `6.20:1` WCAG AA contrast) used strictly for the **single primary action per screen** (`Browse Full Catalogue`, `Add to Quote`, `Submit Request for Quote`, `Submit Custom PU Enquiry`, `Send Enquiry`)
  - Red appears **only** inside genuine product photography (e.g., red PU treads / red PVC wheels)

---

## 2. Typography (Self-Hosted)

| Role | Font Family | CSS Variable | Usage |
| --- | --- | --- | --- |
| **Display / Headings** | `Barlow Condensed` (600, 700) | `--font-barlow-condensed` | Hero statement, page titles, product family titles, category headings |
| **Body / UI** | `IBM Plex Sans` (400, 500, 600) | `--font-ibm-plex-sans` | Descriptions, technical highlights, forms, navigation |
| **Part Codes & Specs** | `JetBrains Mono` (400, 500, 600) | `--font-jetbrains-mono` | Model codes (`LY-1314`, `29100G`), `tabular-nums lining-nums` dimensional tables, page references (`CAT. P.27`), tight small-caps spec headers |

---

## 3. Core Layout Patterns

1. **Header**: Slim utility bar (Bhosari, Pune works address + `7083999044` PU & `9226728199` Casters) above a clean wordmark bar (`Products`, `Load Selector`, `Custom PU`, `About`, `Contact`, `Sign In / My Enquiries`, and text-and-count `Request Quote (n)`). No admin links or references anywhere.
2. **Home (`/`):** Asymmetric editorial split on `#F6F4EF` paper — statement + single orange CTA + hairline-ruled **Series Index** (`FY`, `ML`, `LY`, `GD`, `ZIGMA`) on the left, one real featured product on a flat `#ECEAE3` plate on the right. Followed by the 3-pillar **Engineering • Trading • Consultancy** band, compact 10-category index grid, **Custom PU Development** callout, and contact strip.
3. **Listing (`/products`, `/categories/[slug]`):**
   - **Desktop**: Persistent `264px` left **Index Rail** (`Index Search`, `Categories`, `Series`, `Load Capacity kg`, `Wheel Diameter mm`, `Mounting Type`, `Wheel Material`), paired with **List View (default)** dense hairline engineering table (`Plate`, `Code`, `Family & Ref`, `Series`, `Wheel Ø`, `Load kg`, `Type chips`, `Price on request`, `Inspect Specs →`) and a `List View | Grid View` toggle.
   - **Mobile**: Collapsible **Bottom-Sheet Filter Drawer** (`44px+` touch targets) + stacked hairline rows.
4. **Product Detail (`/products/[slug]`):** Two columns — sticky left column (38%) with `#ECEAE3` photo plate, corner registration ticks, thumbnail strip, catalogue ref, warranty badge (only where printed in PDF), configuration dropdown, qty, and single orange `Add to Quote`; right main column (62%) with sticky-header monospace Variant & Specification Matrix + `Unit Legend` bar.
5. **Quote List, Custom PU, My Enquiries, Contact**: Consistent hairline-ruled two-column layouts on desktop, `44px` minimum touch targets on mobile, `"Price on request"` everywhere, and strictly verified catalogue facts.

---

## 4. Stitch Reference Screens (`stitch_web/`)

16 screens generated (desktop + mobile):
- `01_home_desktop.png`, `02_home_mobile.png`
- `03_listing_list_desktop.png`, `04_listing_grid_desktop.png`, `16_listing_mobile.png`, `05_filter_drawer_mobile.png`
- `06_product_detail_desktop.png`, `07_product_detail_mobile.png`
- `08_quote_list_desktop.png`, `09_quote_list_mobile.png`
- `10_custom_pu_desktop.png`, `11_custom_pu_mobile.png`
- `12_my_enquiries_desktop.png`, `13_my_enquiries_mobile.png`
- `14_contact_desktop.png`, `15_contact_mobile.png`
