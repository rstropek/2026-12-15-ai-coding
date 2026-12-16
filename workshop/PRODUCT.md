# Product

<!-- impeccable:product-schema 1 -->

Source: `spec/2026-12-16-wichteln.md` (German, draft) plus answers from the init interview on 2026-12-16. The spec holds the detailed rules; this file holds what design and build work must not lose.

## Platform

web

## Users

A family doing Wichteln (Secret Santa) together in one room, sharing one phone. The spec's examples range from "Kind" to "Oma".

- **Organiser** (_Organisation_): enters all names, sets optional rules, starts the draw, and can open the overview at any time afterwards. Usually also takes part.
- **Participant**: receives the phone for a short turn, confirms who they are, unwraps a virtual gift, learns whom they give a present to, hides it, and passes the phone on. Does no setup.

## Product Purpose

Draw who gives a present to whom, fairly and within the family's rules, and turn finding out into a small shared moment.

Version 1 succeeds when a round of at least 3 people can be played on a phone from entering names to the closing confetti, every draw is valid, and nobody sees someone else's draw by accident.

## Positioning

The draw happens together in the room: one phone goes round and each person unwraps their own gift on it. There is no login, no email, no personal link, and names and draws never leave the browser.

## Operating Context

- One phone, handed from person to person, with others nearby who could glance at the screen.
- Interruptions are normal: the screen locks, the page reloads, someone presses "Zurück".
- Flow: enter names → set rules (optional) → draw → pass around → closing celebration.
- A turn: "Gib das Handy an Oma" → "Ich bin Oma" → tap the gift → name appears → "Verstecken und weitergeben".

## Capabilities and Constraints

**Confirmed**

- Everyone is in the same place. People who are absent are out of scope for version 1.
- Minimum 3 people. Empty and duplicate names are rejected with a hint at the input field. Each person automatically gets a colourful Wichtel figure.
- Rules: _Ausschluss_ (two people do not draw each other) and _fixe Kombination_ (A gives to B, in that direction only).
- Each person gives to exactly one other person and receives from exactly one. Nobody draws themselves. The choice among all valid distributions is random.
- Unsatisfiable rules block the draw and the app explains why. If only one distribution is possible, the app warns but does not block.
- Reload, a locked screen or browser "Zurück" never reveals a draw. Reload and a locked screen always return to "Gib das Handy an …".
- Someone who forgot their draw can reopen the gift after a confirmation.
- The overview sits behind a spoiler warning only. This is not real protection and must not be presented as such.
- Changing names or rules after the draw requires a new draw. That, and starting a new round, each need confirmation first.
- People, rules, distribution and opened status are stored unencrypted in this browser's localStorage. Clearing browser data loses the round.
- All app logic runs in the browser. The draw is a separate function from the UI, with automated tests.
- Existing codebase: Next.js 16, React 19, Tailwind 4, TypeScript. `npm run qa` must pass.

**Out of scope for version 1:** budget and date, wish lists, anonymous messages, several rounds at once, use across devices.

**Open** (the spec contains a proposal, not yet explicitly decided)

- Is the spoiler warning enough for the overview, or is a PIN needed? Proposal: warning only.
- Do exclusions always apply in both directions? Proposal: yes.
- May two people draw each other? Proposal: yes.
- Is anything important missing from version 1, such as budget and date? Proposal: no.

## Brand Commitments

- Name: **Wichteln**.
- UI language: German, informal "du", with short direct sentences as in the spec and click dummy.
- Committed by the spec: playful and colourful ("verspielt bunt"), illustrated Wichtel as SVG, and unwrapping a gift as the reveal. Already rejected there: cosy classic, winter night, reduced modern; scratch card and bauble as the reveal.

## Evidence on Hand

- `spec/2026-12-16-wichteln.md`: written specification with decisions, rejected alternatives and acceptance criteria.
- `spec/2026-12-16-wichteln.html`: click dummy of every screen with sample rounds. The user calls it a first go that needs improvement: a starting point to better, not a binding reference for flow, copy or look.
- `spec/2026-12-16-wichteln-v2.html`: second click dummy, the design the app implements.
- The app in `src/` covers version 1 of the specification. There are no user tests, testimonials, usage figures or brand assets; do not invent any.

## Product Principles

1. **A draw is shown only to its owner.** When state is unclear, fall back to the handover screen, never to an open gift.
2. **A turn needs no explanation.** Someone who has never seen the app can finish their turn from what is on the screen.
3. **The reveal is the event.** Setup stays quick so that the shared moment gets the attention.
4. **Be honest about limits.** Say plainly when rules cannot work, when a draw is guessable, and what the overview does not protect.

## Accessibility & Inclusion

- Optimised for phones, with large buttons and easily readable type.
- Usable with keyboard and screen reader.
- With reduced motion set on the device, animations run much more calmly.
- No formal standard (such as a WCAG level) has been set.
