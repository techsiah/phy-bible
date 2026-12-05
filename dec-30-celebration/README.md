# Dec 30 Celebration 2026

**Event Operations Kit**
**Event date:** Wednesday, 30 December 2026
**Version:** 1.0
**Owner:** [Name]
**Classification:** Internal — organiser use

---

## Overview

A single-evening private celebration built around three programme blocks:

1. **Treasure hunt** — a hosted, screen-controlled hunt with six stations and a final access code.
2. **Dinner** — a served meal and snack bar.
3. **Film screening** — a private screening with a scheduled interval.

This kit contains the plan, the operating checklist, the hunt software, the screening guide, and a readiness review. It is designed to be run by a small team with clearly separated responsibilities.

Open `index.html` for the Event Control Centre — a single page linking to every part of the kit.

---

## Kit contents

| Document | Purpose |
|---|---|
| `index.html` | Event Control Centre — open this first |
| `PLAN.md` | Event summary, run of show, roles, budget, risk register |
| `CHECKLIST.md` | Printable operating checklist, T-7 days through close-out |
| `treasure-hunt/index.html` | Host console and team access screen (self-contained) |
| `treasure-hunt/clues.md` | Clue cards, answer key, score sheet, station setup |
| `movie-screening/PLAN.md` | Screening logistics, technical setup, film shortlist |
| `GRILL-ME.md` | 25-question readiness review with answer key |
| `budget.csv` | Budget tracker, importable into any spreadsheet |

---

## Quick facts

| Item | Detail |
|---|---|
| Doors open | 6:00 PM |
| Treasure hunt | 6:15 PM – 7:15 PM (hard stop) |
| Dinner | 7:15 PM – 8:00 PM |
| Film screening | 8:00 PM – approx. 10:05 PM |
| Close-out | 10:15 PM |
| Venue | [VENUE] |
| Guests | [HEADCOUNT] |
| Final access code | Held by the Treasure Master (`treasure-hunt/clues.md`) |

---

## Operating the treasure hunt

1. Open `treasure-hunt/index.html` in any modern browser. No internet connection or installation is required.
2. Select **Host Console**. Keep it on the host laptop or project it for the room.
3. Use **Reveal Answer** to confirm a team's answer and display the station digit, then **Next Station**.
4. Teams use **Team Access** on a phone or tablet to enter the six digits and unlock the final code.
5. Progress is stored in the browser, and multiple tabs on the same device remain synchronised.

Keyboard shortcuts on the host console: `→` next, `←` previous, `Space` reveal, `H` hint.

Printable clue cards and the full answer key are in `treasure-hunt/clues.md`.

---

## Before the event

Replace every bracketed placeholder in this kit:

- `[VENUE]` — the event location
- `[HEADCOUNT]` — confirmed guest count
- `[BUDGET]` — total approved budget
- `[MOVIE]` — selected film
- `[Name]` — document owner and role assignments

Confirm the six hiding locations match the venue, then update them in both `clues.md` and the `CLUES` array at the top of `treasure-hunt/index.html`.
