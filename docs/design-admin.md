# Admin Console Design System — "Operations Console" (`apps/admin`)

**Stitch Project ID**: `10881913405760175178`  
**Stitch Design System Asset**: `assets/12171505224536651338`  
**Mount Path**: `/admin` (`basePath: "/admin"`, proxied on `:3000` from internal loopback `127.0.0.1:3001`).

---

## Token Separation from Public Site (`apps/web`)

| Dimension | `apps/web` ("Spec-Sheet Editorial") | `apps/admin` ("Operations Console") |
| --- | --- | --- |
| **Canvas Surface** | `#F6F4EF` warm off-white paper | `#F1F4F8` cool slate-grey (Dark: `#0F141C`) |
| **Elevated Panel** | `#ECEAE3` flat plate, `#FBF9F4` surface | `#FFFFFF` panel (Dark: `#161D28`) |
| **Borders** | `#D6D2C7` warm hairline | `#D8E0EA` cool slate border (Dark: `#293548`) |
| **Primary Accent** | `#EE682B` safety orange (single primary CTA) + `#07223F` navy headings | `#163A63` restrained slate-navy (zero brand orange) |
| **Display & Body Font** | `Barlow Condensed` + `IBM Plex Sans` | `DM Sans` (compact 13–14px density) |
| **Numeric / Code Font** | `JetBrains Mono` | `JetBrains Mono` |
| **Theme Modes** | Light paper only | Light & Dark mode (`darkMode: "class"` + `prefers-color-scheme`) |

---

## Semantic Status Tokens (Strictly Status Only)

- **New**: `#1D4ED8` on `#E8F0FE`
- **In Review**: `#B45309` on `#FEF3C7`
- **Quoted / Approved**: `#0F766E` on `#E6F4EA`
- **Closed / Neutral**: `#526071` on `#E8EDF3`
- **Needs Verification / Error / Demo Flag**: `#B91C1C` on `#FEE2E2`
