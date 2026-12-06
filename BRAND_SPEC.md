# Brand Spec — Unified Mobility App

## 1) Brand Foundation

### Brand Purpose
Make local and intercity travel decisions effortless by unifying carpool, taxi, and self-drive in one trusted product.

### Positioning
A one-stop mobility marketplace where users can **book** or **request** travel options based on availability, budget, and intent.

### Brand Promise
- One app, multiple mobility choices
- Transparent pricing and policies
- Trust-first travel decisions

### Personality
- Helpful
- Reliable
- Modern
- Calmly confident
- Practical (not flashy)

---

## 2) Voice & Tone

### Voice Principles
- **Clear first:** direct, short sentences
- **Action-oriented:** tell users what they can do next
- **Reassuring:** especially around safety, payment, and booking status
- **Human:** avoid robotic system language

### Tone by Context
- **Onboarding:** friendly, motivating
- **Search/listing:** concise and factual
- **Trust/safety:** confident and explicit
- **Errors/empty states:** calm, solution-focused

### Microcopy Examples
- Do: `Choose both From and To before searching.`
- Do: `Request sent. Owner usually responds in 7 min.`
- Avoid: `Input invalid.`

---

## 3) Typography

### Font Family
Use **Plus Jakarta Sans** everywhere.

From `constants/fonts.ts`:
- `PlusJakartaSans_400Regular`
- `PlusJakartaSans_500Medium`
- `PlusJakartaSans_600SemiBold`
- `PlusJakartaSans_700Bold`

### Semantic Type Scale (recommended)
- **Display / Hero:** 26–32, Bold
- **Screen title:** 20–24, Bold
- **Section heading:** 16–18, SemiBold/Bold
- **Body primary:** 14–16, Medium/Regular
- **Body secondary/meta:** 12–14, Medium
- **Caption/chips:** 11–12, Medium

### Legibility Rules
- Avoid font sizes below 11
- Prefer `lineHeight` ~1.3–1.45x font size
- Ensure strong contrast for core actions and key data

---

## 4) Color System

> Product currently uses a soft neutral canvas and lime accent for primary actions/trust emphasis.

### Core Brand Colors (current app usage)
- **Canvas:** `#F0F3F8`
- **Surface / Card:** `#FFFFFF`
- **Primary text:** `#031b1c`
- **Secondary text:** `#4A5754`
- **Subtle text:** `#9AA3A1`
- **Border:** `#E2E6EA`
- **Primary accent (CTA):** `#a6eb2e`
- **Accent soft:** `#E2F1AF`
- **Link / highlight orange:** `#f2640e`
- **Success / verification green:** `#0B6E4F`

### Color Roles
- **Primary action:** lime (`#a6eb2e`)
- **Selected/active filter state:** soft lime (`#E2F1AF`)
- **Neutral controls/backgrounds:** white + light gray borders
- **Trust indicators:** green + clear labels (verified, response time)

### Accessibility Notes
- Keep actionable text/icons at WCAG-friendly contrast
- Never use color alone for meaning (pair with icon/text)

---

## 5) Logo & Icon Direction

### Logo Guidance (product-level)
- Keep symbol simple and geometric
- Should suggest movement/route/connection
- Works in monochrome and on light/dark surfaces

### Icon Style
- Rounded, clean, legible at small sizes
- Prefer consistent stroke/weight across app
- Use icons to support meaning, not replace labels

---

## 6) Visual Language

### Layout
- Rounded cards (12–22 radius depending on hierarchy)
- Soft bordered surfaces over light canvas
- Information grouped into compact, scannable sections

### Motion
- Short, springy transitions for taps and tab switches
- Avoid excessive motion that delays task completion
- Motion should confirm interaction, not distract

### Imagery
- Real-world travel context: roads, cities, vehicles, people
- Prioritize clarity and quality over heavy art direction
- In listings, images must support fast comparison

---

## 7) Product Experience Principles

1. **Choice with clarity** — show options, but keep comparisons simple.
2. **Trust before conversion** — highlight acceptance rate, response time, verification, ratings.
3. **Speed to action** — users should reach “Book/Request” in minimal steps.
4. **Consistency across services** — same structural patterns for carpool, taxi, self-drive.
5. **Transparent economics** — show pricing, deposits, limits, and policies upfront.

---

## 8) Key UI Patterns (Current Direction)

### Search Header Pill
- Back button + editable summary in one rounded header unit
- First line: route/location
- Second line: date + passengers/duration

### Filter Pills
- Horizontal quick filters for common constraints
- “Filters” opens full modal with detailed options
- Active pill state uses subtle accent background

### Listing Cards
- Top: visual anchor (image/carousel)
- Middle: essentials (name/spec/price/trust signals)
- Bottom: owner/location/status metadata
- Keep card dense but scannable

### Detail Screens
- Full-page navigation for depth workflows
- Sticky bottom CTA for booking/request actions
- Trust and policy blocks before final commitment

---

## 9) Trust UX Requirements

For decision-making screens (results + detail), prioritize:
- Acceptance rate
- Avg response time
- Cancellation rate
- Verification state
- Rating + review count
- Clear pricing and deposit details
- Booking requirements/documents

---

## 10) Content Rules

- Use sentence case for body and labels
- Keep labels short (`Avg response`, `Verified owner`)
- Prefer concrete numbers (`7 min`, `96%`) over vague terms
- Empty states must include recovery action (`Clear filters`, `Edit search`)

---

## 11) Do / Don’t

### Do
- Keep service modules visually unified
- Make critical info visible before CTA
- Use consistent spacing, corner radius, and type hierarchy

### Don’t
- Hide pricing rules or trust signals behind too many taps
- Overload cards with low-priority content
- Use inconsistent font families or accent colors

---

## 12) Implementation Notes (for this repo)

- Use `FontFamily` constants from `constants/fonts.ts`
- Keep color tokens centralized and reused per module
- Prefer reusable building blocks (header pill, filter pills, trust chips, cards)
- For future expansion, add shared design tokens file for:
  - spacing scale
  - radius scale
  - semantic color aliases
  - elevation/shadow presets

