# Smart Canteen Management System — Design-First UI Spec

Built using the `/design-first-ui-prompting` specification framework and PRD Section 7.

```text
GOAL
- What are we making? Smart Canteen Management System (Initial Setup Hub + upcoming student ordering & staff queue screens)
- Who is it for? College students ordering food on mobile phones and canteen staff managing orders/menu
- What’s the success criteria? Calm, scannable hierarchy, instant readability on mobile, zero visual clutter

FORMAT
- Viewport: Mobile-first responsive (375px base up to 768px/1024px container, max-w-3xl for setup, max-w-5xl for menu/admin)
- Safe margins: px-4 py-8 on mobile, sm:px-6 sm:py-12 on tablet/desktop

LAYOUT (wireframe in words)
- Grid: Single-column mobile stack, expanding to a balanced 2-column card grid (sm:grid-cols-2) on wider screens
- Placement: Compact top bar (brand mark left / live status pill right) -> Hero summary card -> 2-column verification & token grid -> Route index card
- Hierarchy: Micro label (emerald uppercase) -> H1 (semibold stone-900) -> Supporting body (stone-600) -> Primary emerald CTA / secondary stone actions

TYPE SYSTEM
- Font vibe: Inter (Google Fonts, system sans fallback)
- Weights: H1 600, section titles 600, body 400, labels/pills 500
- Leading: tight for H1, relaxed (leading-relaxed) for body copy
- Tracking: micro uppercase section labels slightly wider (tracking-wider)

COLOR + MATERIAL
- Background: #FAF8F5 (warm off-white canvas)
- Surface: #FFFFFF cards with 1px stone-200 borders and shadow-xs
- Text: stone-900 primary, stone-600 secondary, stone-500 muted
- One accent only: Emerald (emerald-600 primary actions, emerald-700 labels, emerald-50 tints)
- Semantic order status pills:
  - pending: amber (bg-amber-50 text-amber-800 border-amber-200)
  - preparing: sky (bg-sky-50 text-sky-800 border-sky-200)
  - ready: emerald (bg-emerald-50 text-emerald-800 border-emerald-200)
  - completed: stone (bg-stone-100 text-stone-700 border-stone-200)
  - cancelled: rose (bg-rose-50 text-rose-800 border-rose-200)

IMAGERY / UI STYLE
- UI style: Minimal, calm, comfortable soft cards with generous spacing and rounded-2xl / rounded-xl corners
- Motion: Subtle hover and color transitions only (transition-colors); no heavy animations

CONSTRAINTS
- FONT: INTER
- STYLE: MINIMAL CALM CARDS
- MODE: WARM LIGHT (#FAF8F5)

NEGATIVE PROMPT
- No dark/neon dashboards, no multi-accent rainbow palettes
- No heavy drop shadows or glassmorphism clutter
- No client-side role selectors
```
