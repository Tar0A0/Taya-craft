# TAYACRAFT Design System Master (TAYA Kitchen Dark Architectural Luxury)

> Aligned with Official TAYA Kitchen (`https://www.tayakitchen.com.tw/`) × Anti-AI-Slop Editorial Design
> **Category**: `#161 Home Decoration & Interior Design` × `#84 Architecture / Interior`
> **Aesthetic Direction**: Dark Architectural Gallery (`#1E1E1E` / `#242424` / `#171717`) + Champagne Bronze (`#DA9B66`) + High-Contrast Pure White Footer (`#FFFFFF`)

---

## 1. Visual Direction & Brand Essence

- **Core Metaphor**: *"TAYA Architectural Showroom meets Interactive 2.5D CAD Living Studio"* — combining TAYA Kitchen's dark gallery minimalism and champagne bronze precision with editorial asymmetric spreads.
- **Surface Philosophy**:
  - Charcoal Gallery base (`#1E1E1E`)
  - Alternating architectural bands (`#242424`)
  - CAD Workspace (`#171717`) for the 3D Simulator `#game` and recessed controls
  - Pure White Contrast Footer (`#FFFFFF`) with `#565656` / `#636363` / `#9A5A23` typography
- **Strict Anti-AI-Slop Invariants**:
  - `0px` corners (`border-radius: 0`) across all UI elements
  - `0` elevation shadows (`box-shadow: none`)
  - `0` glassmorphism (`backdrop-filter: none`)
  - `0` CSS gradients (`linear-gradient` / `radial-gradient`)
  - `0` side-accent stripes (`border-left-width <= 1px`)
  - `0` capsule pills (crisp `1px solid` hairlines `#343434` / `#4A4A4A`)
  - Never override `transform` on `#barTayaCost` or `#barTayaWaste` (GSAP owns `scaleX`)

---

## 2. Color Tokens (Dark Architectural Gallery Palette)

| Token | Value | Material Reference | Role |
| :--- | :--- | :--- | :--- |
| `--taya-gallery` (`--dark-bg`) | `#1E1E1E` | Charcoal Gallery Plaster | Primary page canvas |
| `--taya-band` (`--card-bg`) | `#242424` | Matte Basalt / Slate | Alternating bands & elevated cards |
| `--taya-cad` (`--surface`) | `#171717` | Anodized Dark CAD | 3D simulator `#game` workspace & recessed inputs |
| `--taya-hairline` (`--card-border`) | `#343434` | Hairline Aluminum Joint | Standard 1px architectural dividers |
| `--taya-bronze` (`--amber`) | `#DA9B66` | TAYA Champagne Bronze | Primary accent, active controls & filled CTAs |
| `--taya-bronze-ink` | `#141414` | Deep Obsidian Ink | High-contrast text on filled `#DA9B66` buttons (≥ 7.9:1) |
| `--taya-slate` (`--teal`) | `#6BA892` | Anodized Architectural Slate | 6063-T6 track engineering & structural specs |
| `--taya-sage` (`--green`) | `#7DB36E` | Circular Sage | ESG sustainability, circular market & Life+ care |
| `--taya-alert` (`--danger`) | `#E58573` | Architectural Terracotta | Pain-point diagnostics & legacy renovation waste |
| `--taya-ink` (`--text-primary`) | `#F5F5F5` | Gallery White Ink | Primary headings & titles (≥ 14:1 on `#1E1E1E`) |
| `--taya-ink-secondary` (`--text-secondary`) | `#CCCCCC` | Warm Stone Light | Body copy & descriptions (≥ 9.5:1 on `#242424`) |
| `--taya-ink-muted` (`--text-muted`) | `#A3A3A3` | Brushed Ash | Captions & metadata (≥ 5.4:1 on `#2A2A2A`) |
| `--taya-footer-bg` | `#FFFFFF` | Pure Gallery White | Contrast footer surface |
| `--taya-footer-body` / `--taya-footer-muted` / `--taya-footer-bronze` | `#565656` / `#636363` / `#9A5A23` | Footer Ink & Warm Bronze | WCAG AA compliant footer text (≥ 5.3:1 on `#FFFFFF`) |

---

## 3. Tri-Font Architectural Editorial Typography

- **Display / Editorial Serif (`--font-display`)**: `'Noto Serif TC', Georgia, serif`
  - Used for `.section-title .title-heavy`, `.hero-tagline`, `.concept-intro .big-quote`, `.insight-quote p`, and `.core-problem p`.
- **UI & Body Sans (`--font-sans`)**: `'Inter', 'Noto Sans TC', system-ui, -apple-system, sans-serif`
  - Used for UI controls, navigation, cards, and body copy (`line-height: 1.75`, `60ch–70ch` measure).
- **Technical Blueprint Mono (`--font-mono`)**: `'JetBrains Mono', ui-monospace, monospace`
  - Used for `.section-tag`, `.blueprint-phase-num`, `.arch-card-layer`, `.hero-spec-item strong`, `.sim-dock-funds`, `.sim-dock-card-price`, and tabular engineering tolerances (`±0.5mm`, `6063-T6`).

---

## 4. Layout, Framing & Accessibility Discipline

1. **Crisp 1px Hairline Framing**:
   - Interior photography (`.hero-showcase-frame`, `.insight-image`, `.vr-feature img`, `.track-system img`, `.circular-economy img`) uses an 8px matte frame (`background: #171717; padding: 8px; border: 1px solid #343434;`).
2. **WCAG 2.2 AA Compliance (`>= 4.5:1`)**:
   - All interactive controls, simulator deck tabs (`live`, `hardscape`, `shop`, `build`), bottom dock, modals, and pure-white footer enforce solid backgrounds and `>= 4.5:1` foreground contrast.
3. **Motion & Focus Discipline**:
   - Micro-interactions use `200ms cubic-bezier(0.16, 1, 0.3, 1)` and respect `prefers-reduced-motion: reduce`.
   - `:focus-visible` uses `outline: 2px solid #DA9B66; outline-offset: 2px;` without `box-shadow`.
