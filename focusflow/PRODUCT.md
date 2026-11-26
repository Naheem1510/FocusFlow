# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The general public: anyone who wants one place for tasks, notes, calendar, habits, expenses and focus sessions. A smaller group also uses the hidden Vault for private, end-to-end encrypted chat that sits behind an ordinary-looking productivity app.

## Product Purpose
FocusFlow is a personal productivity suite (the Surface) that hides an encrypted chat layer (the Vault). Success means the Surface is a genuinely good daily tool on its own, and the Vault is private, quick and pleasant to chat in.

## Positioning
A productivity app that is also a disguise. The Surface has to be convincing and useful enough that nobody looks further. The Vault offers real E2E encryption (ECDH/X3DH, AES-GCM) over a relay that never sees plaintext.

## Operating Context
- The app works without signing in (guest mode, localStorage) and has optional zero-knowledge encrypted cloud sync.
- There are three ways into the Vault: tapping the logo 5×, typing `vault` in search, or Ctrl/Cmd+Shift+K. Esc is the panic exit back to the Surface.
- The same code ships as an Android app through Capacitor, and there is an Expo app in `../mobile`.

## Capabilities and Constraints
- Surface: Dashboard, Tasks, Notes (rich text, wiki links, graph), Calendar, Habits, Expenses (with scanner), Focus timer, Settings, Support.
- Vault: multi-room chat with saved contacts, reactions, delivery state, burn timers, PIN lock, and an offline mailbox.
- The browser title and metadata must never reveal the Vault.

## Brand Commitments
- Name: FocusFlow.
- 2026-11-26 (supersedes the earlier "keep the charcoal/terracotta identity" note): the user wants an iOS-style glossy, translucent glass OS feel across the whole app. It should feel rich and premium, never AI-generated. Light and Dark modes must be selectable in Settings. The wallpaper is a soft one drawn in code. The Vault uses the same glass with a darker tint, so it reads as a different place without breaking the system. The user chose the "Dusk" palette direction.
- The Vault should feel friendly and expressive (emoji-rich), not like a cold tactical console.

## Evidence on Hand
There are no testimonials, user counts or press. None may be invented.

## Product Principles
1. The Surface must hold up as a real product on its own.
2. Getting to the Vault and leaving it is instant and leaves no trace.
3. Privacy claims stay strictly true to what the crypto does.
4. Everyday warmth beats showy chrome.
