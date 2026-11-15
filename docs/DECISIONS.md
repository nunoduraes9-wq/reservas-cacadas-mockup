# Decisions taken while building the mockup

`REQUIREMENTS.md` is the source of truth. Its assumptions A1–A8 (§12) are applied as written. The points below are gaps or ambiguities that I resolved myself during the build, each with the simplest workable option.

## Money and pricing
1. **Amounts are integer cents.** Percentages are applied in basis points with half-up rounding to the cent (`src/domain/money.ts`). For example, 2,5 % of 45,00 € = 1,125 € → **1,13 €**.
2. **pt-PT format:** `105,00 €`. Thousands are grouped with a space only from five digits up (`1234,56 €`, `12 345,67 €`), following Portuguese typographic convention.
3. **The ledger has signed entries.** A cancellation never deletes anything. It appends reversal entries (negative `valor_entidade`, `comissão_entidade`, `comissão_caçador`) plus a `reembolso`, `retenção_plataforma` or `penalização_entidade` entry. Totals are the sum of the entries. Platform gross revenue = hunter fees + entity commissions + penalties + retentions.

## Cancellations and resale
4. **Which booking counts as a resale.** Any booking for the same jornada that is created *after* a hunter's cancellation, and then confirmed, fills the oldest pending resale slot (FIFO), even if the jornada also had never-sold free slots. This is the simplest rule that makes scenario 4 work, and it favours the hunter who cancelled.
5. **Unresold cancellations are settled at the jornada start** (A6). They are also settled as "não revendida" if the entity cancels the jornada first, because the hunter had already given up the slot.
6. **Giving up before paying** (the "Desistir" button on the payment screen) moves the booking to `expirada` and releases the slot. No new status was added.

## Payments and holds
7. **Transfer is offered only while `start − 24 h > now`.** The deadline is `min(now + 48 h, start − 24 h)`. MB WAY holds are 15 min, capped at the jornada start.
8. **MB WAY auto-confirms after 5 simulated seconds.** The dev menu can switch this off, so an MB WAY hold can be left to expire, and can confirm a payment by hand.
9. **Hold for lottery winners:** 48 h from the draw (capped at the jornada start). The hunter picks the payment method when paying.

## Lottery
10. **Residents and members share the top priority rank.** Each rank is shuffled with a seeded PRNG (mulberry32). Entrants are sorted by id first, so the same seed always gives the same order. The seed is stored on the jornada and in the audit log.
11. **The draw can run as soon as the application deadline has passed.** `lotteryAt` is the announced date and is not enforced. The seed field defaults to a value derived from the clock and can be edited.
12. **Reserve list:** when a lottery booking expires or is cancelled before the jornada starts, the next reserve gets a `pendente_pagamento` booking with a 48 h hold. Lottery jornadas never switch to direct booking.
13. **Priority criteria (residence, membership) are soft:** they only set the priority group. Licence and insurance are hard criteria that block.

## Location, field day, declarations
14. **Exact location is decided per zone.** A hunter sees the perimeter and meeting point of a zone if they have any confirmed-or-later booking (confirmada, presente, declarada, validada, ausente) in that zone, including past ones. The seed gives Ana no booking in ZCM de Vale Fictício, so the reveal in scenario 1 is visible.
15. **Check-in is allowed at any time on the jornada's calendar date** (simulated clock).
16. **Declaring requires a check-in** (`presente`). The hunter's app says so if the entity hasn't checked them in yet. The window closes 48 h after the jornada ends (A7).
17. **Corrections keep the declared values in `entries` and put the validated values in `correction.after`,** together with the mandatory reason. Reports show declared and validated totals side by side.
18. **Confirmed bookings without a check-in become `ausente` at the jornada end time.**
19. **"Hunting effort" (§9)** is shown as validated harvest per participant present. Attendance duration is not tracked.

## Simulated clock and seed
20. **The clock runs in real time** (1 simulated second per second) and can be paused. Jumps process every due event (MB WAY auto-confirm, hold expiry, settlement at start, absences at end) in chronological order. Moving the clock backwards is not offered.
21. **"Ir para a data da jornada"** moves the clock to the chosen jornada's start time. A "Fim" button moves it to one minute after the end.
22. **The seed is replayed through the real engine** on a timeline that starts 40 days before "now", so every ledger and audit entry is consistent. "Now" after a reset is **16/11/2026 07:30**. The pending transfer has the fixed reference `JR-7K3Q9-T` used in AC-A2.
23. **The seed has 14 hunters (the minimum was 6).** AC-E2 needs 12 applicants with 4 residents. The 6 "named" hunters from §11.1 are Ana, Bruno, Carla, Diogo, Eduardo and Filipa.

## UI and privacy
24. **Entity operational views show hunter names** (Inscritos, Terreno, Revenda, Financeiro). These are the "entity's own operations views" allowed in §5.6. Relatórios and Estatísticas show aggregates only.
25. **CSV export** uses `;` as separator, decimal commas and a UTF-8 BOM, so pt-PT Excel opens it correctly.
26. **Stack:** as recommended, with Zustand for the store, Tailwind CSS v3, Leaflet used directly (no react-leaflet) and `qrcode.react` for QR codes. Map animations are off, so fast navigation never leaves a half-destroyed map.
