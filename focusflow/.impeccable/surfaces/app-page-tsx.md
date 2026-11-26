---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components"]
---

# Surface brief: FocusFlow app shell (all screens)

Scope: the whole web app, meaning the Surface screens (Dashboard, Notes, Tasks, Calendar, Focus, Habits, Expenses, Settings, Support), auth, and the Vault. Mode: Operate.
Audience: the general public using a daily productivity tool. A smaller group uses the hidden Vault chat.
Pinned by the user (2026-11-26): an iOS-style glossy, translucent glass OS feel. A Light/Dark setting in Settings. A soft wallpaper drawn in code. The Vault uses the same glass with a darker tint. The user chose the "Dusk" direction.

## Direction contract

THESIS: FocusFlow becomes a glass operating system at dusk. Chrome floats as frosted glass over a slow sunset wallpaper, while content sits on calmer, thicker sheets. It refuses the category default of flat dark cards in a grid, and it refuses glass painted onto every element.

OWN-WORLD: The wallpaper is indigo shading to plum, with ember and apricot glows in dark mode; light mode uses apricot, rose and sky haze. There are two materials. Glass (blur 28px, saturate 180%, 1px white hairline, top specular sheen) covers chrome only: sidebar, tab bar, toolbars, popovers, sheets and modals. Sheet is a near-opaque tinted fill used for content cards, with no blur stacking. The accent is persimmon #FF6B3D, reserved for active and actionable states only (raise from the airport-wayfinding challenger). One system sans carries display, body and captions (raise from the design-annual challenger). All numbers use tabular figures (raise from the Ikeda challenger). Corners are continuous and large: 22px for sheets, full pills for controls.

STORY: Users understand at a glance where they are, see today's work on calm sheets, and act through floating glass controls that respond like physical objects.

FIRST VIEWPORT: On desktop, a floating glass sidebar sits inset 12px from the edges over the dusk wallpaper. The Dashboard has an iOS large title with a tabular summary line under it, then a two-column grid of sheets. The primary action is the persimmon "New" pill in the sidebar. On mobile, a glass top bar and a floating glass tab bar at the bottom.

FORM: The pinned iOS glass world, rendition 2 on my ordered list (Dusk, Impeccable's pick, chosen by the user). seed: none (unavailable). The 4.3.1 CLI printed no seed reference line. Signature interaction: controls press down with a spring (scale 0.96) and release with overshoot, and the active nav pill glides between items. Motion grammar: one spring family (stiffness 420, damping 34), opacity plus transform only, the blur is never animated, and reduced motion becomes crossfades.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Pinned exceptions
- Emoji in the Vault UI (empty states, notices, openers, labels) are a user requirement, not decoration standing in for icons. The user asked on 2026-11-26: "include more emojis and make the chat feel more user friendly smooth." The Surface keeps drawn lucide icons.

## Open decisions
- Wallpaper presets and user uploads are out of scope (not chosen).
