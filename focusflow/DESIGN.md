---
name: FocusFlow
description: A glass operating system at dusk for notes, tasks, time and money.
colors:
  persimmon: "rgb(255 107 61)"
  persimmon-hover: "rgb(255 134 96)"
  persimmon-light: "rgb(217 72 28)"
  persimmon-light-hover: "rgb(192 58 18)"
  on-accent: "rgb(26 11 5)"
  on-accent-light: "rgb(255 255 255)"
  vault-teal: "rgb(69 200 216)"
  vault-teal-light: "rgb(14 124 137)"
  dusk-ground: "rgb(14 13 34)"
  dawn-ground: "rgb(247 240 242)"
  label: "rgb(250 246 252)"
  label-secondary: "rgb(236 230 246 / 0.76)"
  label-tertiary: "rgb(236 230 246 / 0.58)"
  label-light: "rgb(28 20 36)"
  glass-dusk: "rgb(40 34 70 / 0.46)"
  glass-dawn: "rgb(255 255 255 / 0.52)"
  sheet-dusk: "rgb(34 30 60 / 0.56)"
  sheet-dawn: "rgb(255 255 255 / 0.6)"
  fill: "rgb(255 255 255 / 0.075)"
  hairline: "rgb(255 255 255 / 0.1)"
  danger: "rgb(255 106 94)"
  success: "rgb(78 214 142)"
  warning: "rgb(255 198 74)"
  wallpaper-indigo: "#3a2f8a"
  wallpaper-plum: "#6e2458"
  wallpaper-ember: "#ff6a3d"
  wallpaper-apricot: "#ffae78"
  wallpaper-sky: "#c7d8ff"
  wallpaper-rose: "#f7c6d8"
  wallpaper-peach: "#ffc19b"
  wallpaper-lilac: "#e2d3ff"
typography:
  large-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "34px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "\"ss01\", \"cv11\", \"tnum\""
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI Variable Text\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"ss01\", \"cv11\", \"tnum\""
  body-small:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI Variable Text\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI Variable Text\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.33
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI Variable Text\", \"Segoe UI\", system-ui, Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "\"SF Mono\", ui-monospace, \"Cascadia Code\", Menlo, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 400
rounded:
  sm: "8px"
  field: "12px"
  sheet: "22px"
  chrome: "28px"
  pill: "9999px"
spacing:
  chrome-inset: "12px"
  screen-x: "16px"
  screen-x-desktop: "48px"
  grid-gap: "20px"
  sheet-padding: "24px"
components:
  button-primary:
    backgroundColor: "{colors.persimmon}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body-small}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.persimmon-hover}"
  button-tinted:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.persimmon}"
    typography: "{typography.body-small}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  input-field:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.label}"
    typography: "{typography.body-small}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
  search-field:
    backgroundColor: "{colors.glass-dusk}"
    textColor: "{colors.label}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 16px 10px 40px"
  sheet-card:
    backgroundColor: "{colors.sheet-dusk}"
    textColor: "{colors.label}"
    rounded: "{rounded.sheet}"
    padding: "{spacing.sheet-padding}"
  sidebar:
    backgroundColor: "{colors.glass-dusk}"
    rounded: "{rounded.chrome}"
    width: "248px"
    padding: "16px 12px"
  nav-item:
    textColor: "{colors.label-secondary}"
    typography: "{typography.body}"
    rounded: "{rounded.sheet}"
    padding: "8px 12px"
  nav-item-active:
    textColor: "{colors.label}"
  tab-bar:
    backgroundColor: "{colors.glass-dusk}"
    rounded: "{rounded.pill}"
    padding: "6px"
  dialog:
    backgroundColor: "{colors.glass-dusk}"
    textColor: "{colors.label}"
    rounded: "{rounded.chrome}"
    padding: "24px"
---

# Design System: FocusFlow

## Overview

**Creative North Star: "The Glass OS at Dusk"**

FocusFlow is a small operating system seen at sunset. A slow, code-drawn wallpaper (indigo shading into plum, with ember and apricot glows; in light mode a haze of sky, rose, peach and lilac) fills the window, and the whole interface floats over it. Two materials divide the work. Frosted glass is reserved for chrome: the inset sidebar, the mobile top bar and floating tab bar, toolbars, popovers, dialogs and bottom sheets. Content sits on calmer sheets: rounded, softly blurred tinted panels that let the dusk show through without competing with the words on them.

The interface behaves like physical objects. Every button gives under the finger and springs back, the active nav pill glides between rows, and dialogs pop up from 94% on one shared spring. Colour is quiet. Labels sit in three tiers of warm off-white, and a single accent (persimmon by default, user-selectable) marks only what is active or actionable. The Vault, the hidden chat layer, keeps the same glass but shifts the wallpaper and the accent to a deep-sea teal night, so it reads as a different place inside the same system.

Density is calm rather than packed: large iOS-style screen titles, a tabular summary line, then a 12-column grid of sheets with 20px gutters. One system family carries everything from 52px titles to 10px tab labels, and every number in the app uses tabular figures.

**Key Characteristics:**
- A living, blurred wallpaper drawn in CSS (four drifting colour blobs plus film grain), never an image.
- Two materials: glass for chrome, sheet for content. Glass never wraps content cards.
- One accent, used only for active and actionable states; the user picks it from five, and the Vault overrides it with teal.
- One system sans (SF Pro / Segoe UI Variable) at every size, with tabular numerals everywhere.
- Large continuous corners: pills for controls, 22px sheets, 28px floating chrome.
- One motion family: spring 420/34 and the curve cubic-bezier(0.32, 0.72, 0, 1).

## Colors

A dusk palette of deep indigo ground, warm off-white labels and one hot accent, re-tinted wholesale for light mode and for the Vault. Every token is stored in `app/globals.css` as RGB channels (with an optional default alpha) so opacity modifiers compose; light mode swaps the whole set under `[data-theme="light"]` and the Vault re-tints under `[data-vault="true"]`.

### Primary
- **Persimmon** (persimmon / persimmon-light): the default accent. Filled primary pills ("New", "Create", "Sign in"), today's date dot, the active nav icon, link text, the caret, the focus ring, text selection (at 28%). Hover deepens to **Persimmon Hover** in dark and **Persimmon Light Hover** in light. Text on a filled accent uses **On Accent** (near-black in dark, white in light).
- The accent is a user setting with five presets, each a dark/light channel pair: Persimmon, Lagoon, Amber, Rose, Iris (`ACCENTS` in `store/useSettingsStore.ts`). Components must read the accent token, never a literal persimmon value.
- **Accent Soft**: the accent at 16% (dark) or 12% (light). The active nav pill, the active tab-bar pill, the hover state of tinted buttons.

### Secondary
- **Vault Teal** (vault-teal / vault-teal-light): replaces the accent everywhere inside the Vault. The Vault wallpaper turns to deep sea (#04080f ground, #0d3546, #1a2150, #0f6066, #2a1d4c blobs) and glass and sheets take a cooler tint.

### Neutral
- **Dusk Ground** (dusk-ground): the page ground and wallpaper base in dark mode. **Dawn Ground** (dawn-ground) in light.
- **Label** (label / label-light): primary text and titles.
- **Label Secondary** (label-secondary): body support text, inactive nav rows, meta lines. 76% alpha in dark, 74% in light.
- **Label Tertiary** (label-tertiary): placeholders, captions, separators like the middle dot. 58% alpha in dark, 62% in light.
- **Glass Dusk / Glass Dawn**: the chrome material fill; see Elevation.
- **Sheet Dusk / Sheet Dawn**: the content material fill.
- **Fill** (fill): control fill on any material: inputs, segmented-control track, tinted buttons, hover rows. 7.5% white in dark, 6% plum-black in light.
- **Hairline** (hairline): 1px dividers and field borders at 10%.

### Status
- **Danger** (danger): destructive confirm labels, high-priority dots. **Success** (success): complete-check hover, met goals, low priority. **Warning** (warning): medium priority, recovery-key caution. Each has a darker light-mode value in `globals.css`.

### Wallpaper
- Dark: **Indigo**, **Plum**, **Ember**, **Apricot** blobs over Dusk Ground; ember at 34% and apricot at 20% opacity.
- Light: **Sky**, **Rose**, **Peach**, **Lilac** over #f6eef0; the two lower blobs at 70% and 60%.

### Named Rules
**The Wayfinding Accent Rule.** The accent marks only what is active or actionable: the current nav row, the primary button, today, links, focus. It is never a decorative fill, a heading colour or a background wash.

**The Token-Only Colour Rule.** Every UI colour goes through a theme token so one class works in dark, light and Vault. A literal colour in a component is a bug, except user-content swatches in the rich-text editor.

## Typography

**Display Font:** SF Pro Display (with Segoe UI Variable Display, Segoe UI, system-ui, Roboto)
**Body Font:** SF Pro Text (with Segoe UI Variable Text, Segoe UI, system-ui, Roboto)
**Label/Mono Font:** SF Mono (with ui-monospace, Cascadia Code, Menlo, Consolas) for keys and codes only

**Character:** One native system family carrying every role, the way an OS does. No webfont is downloaded; hierarchy comes from size, weight and tight negative tracking at the top end. Stylistic sets ss01 and cv11 are on, and all numerals are tabular.

### Hierarchy
- **Large Title** (600, 34px on mobile, 40px from md, line-height 1.25, -0.02em): one per screen, the iOS large title. The Dashboard greeting alone goes to 52px at line-height 1.1. Notes uses a 28px variant beside its list.
- **Headline** (600, 20px, tight tracking): section heads on sheets ("Up next", "Recent notes"); dialog and auth titles use 20–24px semibold.
- **Body** (400, 15px): nav rows, dialog messages, the summary line under the title (18px from md), search input.
- **Body Small** (400–500, 14px): the workhorse for list content, buttons and fields.
- **Label** (500, 12px): meta lines under list items, "All tasks" links.
- **Caption** (400, 11px): field labels, hints, calendar event chips. Tab-bar labels drop to 10px, weight 500.

### Named Rules
**The One Family Rule.** Display, body and captions are the same system family. Hierarchy is built with size and weight, never with a second typeface.

**The Tabular Numbers Rule.** `font-variant-numeric: tabular-nums` is set on body; times, money, counts and streaks always align.

## Layout

Desktop: the glass sidebar floats 12px inset from the top, left and bottom edges (248px wide, 28px corners), and the scrolling content column starts at 264px. Screens sit in a centred column up to 1280px with 48px side padding and 40px top padding. Under each large title, content runs in a 12-column grid from `lg` (the Dashboard splits 7/5) with 20px gaps between sheets; below `lg` it is one column.

Mobile (below `md`, 768px): a full-width glass top bar (respecting the safe area) and a floating pill tab bar inset 12px from the sides and bottom, with four tabs plus "More", which opens the full sidebar as a draggable glass drawer 8px from the edges. Screen padding is 16px; content gets 112px of bottom padding, and a gradient scroll-edge fades content out beneath the tab bar. Toasts lift above the tab bar on mobile and sit 24px from the bottom on desktop.

Sheets use 24px internal padding. List rows inside sheets are separated by hairlines with 14px vertical padding.

## Elevation & Depth

Depth is material, not shadow-first. The wallpaper is the floor; sheets sit just above it; glass chrome floats above everything; scrims dim the world behind dialogs and drawers. Each material carries its own layered shadow: a tight 1–2px contact shadow plus a wide, soft, tinted ambient one, and an inset top highlight that reads as a specular edge.

- **Glass static** (`.glass-static`): glass that only ever floats over the wallpaper (sidebar, Vault panels and header, auth and PIN cards, search field, toggle thumbs) drops the live backdrop blur, since there is nothing sharp behind it to blur.
- **Glass** (chrome only): fill at 46% (dark) or 52% (light), a top-down white sheen gradient to 42%, `backdrop-filter: blur(28px) saturate(180%)`, a 1px white edge at 13% (dark) or 62% (light).
- **Glass Thick**: glass at 90% fill, for bottom sheets and pickers over busy content.
- **Sheet** (content): fill at 56% (dark) or 60% (light), `no backdrop blur (sheets sit on the already-soft wallpaper)`, 1px hairline border, 22px corners.
- **Scrim**: the shadow tint at 38% (dark) or 18% (light).

### Shadow Vocabulary
- **Glass** (`box-shadow: inset 0 1px 0 0 rgb(255 255 255 / var(--shine-a)), inset 0 -1px 0 0 rgb(255 255 255 / calc(var(--shine-a) * 0.25)), 0 1px 2px rgb(0 0 0 / 0.08), 0 18px 48px -16px rgb(var(--shadow) / 0.45)`): all floating chrome.
- **Sheet** (`box-shadow: inset 0 1px 0 0 rgb(255 255 255 / calc(var(--shine-a) * 0.6)), 0 1px 2px rgb(0 0 0 / 0.06), 0 12px 32px -18px rgb(var(--shadow) / 0.35)`): content sheets.
- **Lift** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 8px 24px -8px rgb(var(--shadow) / 0.28)`): the filled primary pill in the sidebar.

### Named Rules
**The Chrome-Only Glass Rule.** Glass is for things that float: sidebar, bars, popovers, menus, toasts, dialogs, sheets, the search field and the segmented-control thumb. Content cards are sheets. If it holds the user's content and scrolls with the page, it is not glass.

**The Honest Fallback Rule.** Under `prefers-reduced-transparency` or without `backdrop-filter`, glass and sheet go to 94–98% opaque and nothing blurs. Every material must stay legible in that state.

## Shapes

Corners are large and continuous. Controls are full pills: buttons, the search field, the tab bar and its active pill, the segmented control, toasts, icon buttons, avatars. Content sheets use 22px. Floating chrome uses 28px: the sidebar, the mobile drawer, menus and popovers, form dialogs, the auth card and bottom sheets. Nav rows and small menu items use 22px pills-in-a-panel; plain text fields use 12px; calendar event chips use 8px. Borders are always 1px hairlines; there are no heavy outlines.

## Components

### Buttons
Tactile and soft: every enabled button scales to 0.965 on press in 90ms and settles back over 220ms on the house curve.
- **Shape:** full pill (9999px).
- **Primary:** accent fill, On Accent text, 14px medium or semibold, 10px × 20px padding. Hover moves to the accent-hover token.
- **Tinted:** Fill background, accent text, 14px medium; hover turns the background to Accent Soft ("Add a task").
- **Plain / text:** accent text with no fill (toast "Undo", dialog "Cancel"); hover adds an Accent Soft or Fill background.
- **Icon:** 36–40px circle, label-coloured glyph, Fill on hover.
- **Destructive:** in alerts, a semibold Danger-coloured label, never a red fill.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** Sheet material.
- **Shadow Strategy:** Sheet shadow (see Elevation).
- **Border:** 1px hairline.
- **Internal Padding:** 24px.

### Inputs / Fields
- **Style:** Fill background, 1px hairline border, 12px corners, 8px × 12px padding, 14px text, Label Tertiary placeholder.
- **Focus:** the border turns accent; keyboard focus elsewhere shows a 2px accent outline offset 2px.
- **Search:** a glass pill with a leading 16px icon; focus adds a 2px accent ring at 50%.

### Navigation
- **Sidebar:** a floating glass panel (248px, 28px corners, inset 12px) with logo, profile chip, the primary "New" pill (its plus rotates 45° on the spring when the quick-action menu opens), the main list, and Settings/Support below a hairline.
- **Nav rows:** 15px, Label Secondary, lucide icon at 19px. Hover adds Fill. Active: Label text in semibold, accent icon, and an Accent Soft pill with a 1px inset accent ring at 20% that glides between rows on the shared spring.
- **Mobile:** glass top bar with menu button and logo; floating glass pill tab bar with 21px icons over 10px labels, where the active tab is accent and sits in a gliding Accent Soft pill.

### Segmented Control
A Fill pill track with 4px padding; the selected segment is a glass pill thumb that glides on the spring (Appearance: Light / Dark / Auto).

### Alert Dialog
iOS-style: a 290px glass card with 22px corners over a scrim, entering from scale 1.08 on the spring. A centred 15px message, then two hairline-split buttons: accent "Cancel" (autofocused) and a semibold Danger confirm.

### Undo Toast
A glass pill, bottom-centre, with the message, an accent "Undo" text button and a small close icon button.

### Wallpaper (signature)
Four soft colour fields drawn once into a small canvas (1/6 of the screen, see `components/layout/Wallpaper.tsx`) and stretched to fill it, static at rest, plus a faint 64px PNG noise tile in plain alpha so the gradients read as light. (Full-screen CSS radial gradients and an SVG noise filter made Gecko browsers such as Firefox and Zen stutter when switching screens.) Nothing animates while the screen is still: an endless drift loop used to force every frame to be redrawn, and was removed for performance. Colours crossfade over 900ms when the theme or Vault changes. Each field also sits at its own depth (28 / 52 / 76 / 40px) and eases against the pointer, or the device tilt on phones, via `useWallpaperParallax`, which passes the offset to the canvases through `lib/parallax`; the loop stops once settled. Settings → Appearance → "Wallpaper follows your movement" turns it off. Drift and parallax both stop under reduced motion.

## Do's and Don'ts

### Do:
- **Do** use glass (blur 28px, saturate 180%) only for floating chrome, and sheet (blur 22px, 22px corners) for content.
- **Do** reference colour through theme tokens so every surface works in dark, light and Vault, and honour the user's accent choice.
- **Do** keep the accent for active and actionable states only.
- **Do** move with the one spring (stiffness 420, damping 34, mass 0.9) or the curve cubic-bezier(0.32, 0.72, 0, 1); animate opacity and transform only.
- **Do** give each screen one large title (600, 34px / 40px, -0.02em) and build hierarchy below it with size and weight in the one system family.
- **Do** use drawn lucide icons on the Surface; emoji are allowed only inside the Vault, which is a pinned user requirement.
- **Do** keep every material legible with transparency reduced and every animation collapsed to a crossfade with motion reduced.

### Don't:
- **Don't** wrap content cards in glass; a grid of glass cards is exactly what this world refuses.
- **Don't** use flat opaque dark cards on a flat background; the wallpaper must show through.
- **Don't** animate `backdrop-filter` or blur values.
- **Don't** add a second typeface or a webfont.
- **Don't** hard-code persimmon or any other literal colour in a component.
- **Don't** use square or small-radius buttons; controls are pills.
