# Catalogue Data Issues & Editorial Log

Every anomaly, missing specification, duplicate code, probable typo, and display correction discovered during ingestion of `compressed-2mb-SKYM_TECH_SOLUTIONS_Casters_Trolleys_Catalogue_Final-combined.pdf` is recorded here. Raw printed values are preserved in `Variant.rawSpecs` and flagged with `needsVerification: true` where applicable rather than silently altering source figures.

## 1. Duplicate Model Codes Across Series / Families
- **`29100YP` / `29125YP` / `29150YP` / `29200YP` and `29100YPB` / `29125YPB` / `29150YPB` / `29200YPB`**:
  - Printed on **p. 10** (`FY` PP Caster with Double Ball Bearing & Double Steel Protection Cap, wheel widths 47 mm, plate `115x100`, load `250–420 kg`) and again on **p. 11** (`ML` YP White PP Ball Bearing Caster with Black Coating, wheel widths 45 mm, plate `114x100`, load `150–250 kg`).
  - **Handling**: Internal unique key is `series + family + code`; printed codes are displayed verbatim on both families and flagged `needsVerification: true` on the ML family.
- **Repeating codes within a row (p. 16)**:
  - `31200TU` and `31150TU` appear identically in both the Swivel and Brake columns of the `Scaffolding C.I. Bonded NRB Rubber Caster` table on p. 16.
  - Photo labels on p. 16 show `FY-11160TU` and `FY-18160TU`, while the table first row prints `11150TU` and `18150TU`.
- **Duplicate row code (p. 29)**:
  - `3131-100` is printed on both the `100x32` and `125x32` rows of `Nylon Yoke Caster with TPR Wheel PP Center Ball Bearing Pillar Type` (second row likely intended as `3131-125`). Preserved raw and flagged.

## 2. Missing or Unrendered Tables / Cells
- **p. 2 (`PU Rollers`)**: Product image in source PDF is a third-party marketplace screenshot containing a rating overlay (`4.2(16)`) and UI buttons. Excluded and replaced with a neutral `"Photo to be supplied"` placeholder (`/products/pu-rollers/placeholder.svg`) pending real photography from the owner.
- **p. 12 (`ML Grey Rubber Caster with Gold Rim`)**: All specification cells except the offset column (`35, 39, 45, 40`) rendered as broken-image placeholders in the PDF. Marked `"Specifications on request"` and flagged `needsVerification: true`.
- **p. 14 (`ML Cast Iron Red PU Double Spring-Loaded Caster`)**: The `Plate Thickness` column rendered a broken-image placeholder. Marked `"Specifications on request"` and flagged.
- **p. 18 (`FY Chrome-Plated TPR Caster with PP Core Bearing`)**: `Wheel Dia × Width` and `Top Plate Size` columns rendered broken-image placeholders. Marked `"Specifications on request"` and flagged.
- **p. 24 (`FY Twin Caster`)**: No specification table is printed in the catalogue; only the four mounting styles (`Threaded`, `Pin 7/16`, `Plate`, `U-Pin`) are shown. Marked `"Specifications on request"` and flagged.
- **p. 31 (`GD Cast Iron Caster Swivel, Fix`)**: Specification table is absent below the heading and photos. Marked `"Specifications on request"` and flagged.

## 3. Partially Occluded First Rows (Read at 400 DPI)
- **p. 11 (`30100PUC / 30100PUCF / 30100PUCB`)**: Top edge of row 1 is slightly overlapped by the blue table header bar; full row read from 400 DPI crop (`142 | 100X48 | 35 | 114X100 | 85X72 | 10X19 | 180`) and flagged for verification.
- **p. 17 (`41050NY / 41050NYF / 41050NYB`)**: Top edge of row 1 is slightly overlapped by the blue table header bar; bolt hole (`6 x 8`) read at 400 DPI and flagged for verification.
- **p. 20 (`11075 / 11075F`)**: Top edge of row 1 is slightly overlapped by the blue table header bar; values (`97 | 75X23 | 32 | 84X72 | 62X50 | 8.5X11 | 40`) read at 400 DPI and flagged.
- **p. 20 (`24025J–24075J`)**: Verified all 6 rows cleanly at 400 DPI.

## 4. Probable Typos & Unit Header Anomalies in Source PDF
- **Load unit header printed as `mm` (pp. 10, 11, 12, 18, 19, 20, 21, 23, 25, 31)**: Tables show a `Kg` weight icon with `mm` text underneath; values are load capacity in `kg`. Spec columns display `kg`.
- **p. 12 (`ML Cast Iron Wheel Caster`)**: Column 5 under the swivel-offset icon prints wheel diameters (`100, 150, 200`). Preserved as printed and flagged.
- **p. 13 (`ZIGMA Spring-Loaded Caster`)**: Load capacity is printed as `"300/200"` (150 mm) and `"350/250"` (200 mm) without a legend explaining static vs dynamic or spring-deflection ratings. Displayed verbatim with tooltip `"as printed in catalogue"` and flagged.
- **p. 15 (`ZIGMA Forged Caster`)**: 300 mm row Swivel Hole Center is printed as `"120 x 6"` (probable typo for `120 x 60`). Preserved raw and flagged.
- **p. 16 (`31150TU`)**: Wheel size is printed as `"150x150"` (probable typo for `150x50`). Preserved raw and flagged.
- **p. 22 (`Platform Hand Truck & Trolleys`)**: Third row (`150X38`, `450 kg`, `1120X700`) contains placeholder zeros (`000`, `00`, `000`) and model string `"LWT-150mm"`. Legible fields imported; zero-filled dimensions marked `"Specifications on request"` and flagged.
- **p. 27 (`ML-1321 / 1322 / 1324`)**: Second row prints wheel size `"100 x 50"` despite `202 mm` overall height and `1000 kg` capacity (probable typo for `150 x 50`). Preserved raw and flagged.
- **p. 29 (`5105-80`)**: Row 1 wheel size printed as `"80 x 72"` (probable typo for `80 x 32`). Preserved raw and flagged.
- **p. 30 (`GD-GS20340PW / PD / PS`)**: Heading states `"GREY | ORANGE PU WHEELS"`, whereas the `Wheel Material` column reads `"Polypropylene (PP)"`. Preserved verbatim and flagged.

## 5. Display Text Typo Fixes (Model/SKU Codes Preserved Verbatim)
- **p. 11, 16, 19, 28, 29, 30**: `"Break"` → `"Brake"` in labels/captions.
- **p. 18**: `"Crome Plated"` → `"Chrome Plated"` in product titles/descriptions.
- **p. 23**: `"Rachet Lever"` → `"Ratchet Lever"` in type label.
- **p. 26**: `"PULLY"` retained in verbatim model names (`HATCHERY (POULTRY) PULLY SMALL` / `BIG`).
- **p. 29**: `"PILLER TYPE"` → `"Pillar Type"`, `"STEAM PILLER"` → `"Stem Pillar"`.
- **p. 30**: `"Loading Hight"` → `"Loading Height"` in table column header.

## 6. Warranty Badge Attribution
The `"Warranty and test certificate given"` badge is enabled **only** on product families where it is printed in the source catalogue:
- p. 10: `FY Anti-Skid PU / PVC Caster`, `FY PP Caster`
- p. 13: `ZIGMA Spring-Loaded Caster`, `ML Aluminium Orange PU Caster`
- p. 14: `ML Double Spring-Loaded Caster`
- p. 27: `LY Cast Iron PU Extra Heavy Duty`, `ML PP Cast Nylon Extra Heavy Duty`
- p. 28: `LY Polyurethane Caster with PP Core (6204)`
*(Note: p. 28 `LY-1100` rubber caster and p. 29 `LY` nylon-yoke / TPR casters do not print the warranty banner on their sections.)*

## 7. Missing Commercial & Contact Fields
- Catalogue contains no prices, email address, or GSTIN. All products display `"Price on request"` and blank `CompanySettings` fields stay hidden publicly and are omitted from quotation PDFs until supplied by the owner.
- Internal production notes (p. 1 `"PHOTO UPDATE"` box and pp. 2–6 `"customer-supplied photograph"` captions) are excluded from the public site.
