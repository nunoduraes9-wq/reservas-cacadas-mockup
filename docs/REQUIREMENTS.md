# Hunting Reservations Platform — Mockup Requirements

> **Source:** "Projeto da App — Plataforma de reservas de caçadas" (October 2026, 15 pages).
> **Purpose of this document:** the complete, build-ready specification for a **clickable, working mockup** that can be implemented without further questions.
> **Status:** v0.1 · 2026-11-15 · items marked **[ASSUMPTION]** are not in the source and were decided here so the mockup can be built. Change them freely; they are listed again in §12.

---

## 1. Product in one paragraph

A platform open to the managing entities of **municipal and tourist hunting zones** (zonas de caça municipais e turísticas) in Portugal. A **hunter** finds a hunt, gets admitted, books and pays for a place, and records the result in the same service. A **managing entity** publishes its zones and hunt days (jornadas), manages registrations, payments, attendance and results. An **administrator** verifies entities and runs the operation (commissions, refunds, complaints). As a side effect, the platform produces structured data about hunting activity.

| For | Value |
|---|---|
| Hunter (Caçador) | Offer organised by species, date, location and price |
| Managing entity (Entidade gestora) | Management of hunt days, registrations, payments and results |
| Sector | Structured data to follow hunting activity |

## 2. Mockup scope

### 2.1 What the mockup is
- **Fidelity: F3, working on synthetic data.** The flows really work in the browser (state changes, totals are calculated, statuses move), but nothing goes to a real server, payment provider or map provider.
- **One web app with three areas**, chosen by a **role switcher** on a fake login screen:
  - **Hunter app**: mobile layout (360–430 px wide). On desktop, show it inside a centred phone-sized frame. It stands in for the future Android/iOS app.
  - **Entity portal**: desktop layout (≥1024 px), still usable on a tablet.
  - **Admin backoffice**: desktop layout.
- **Show a permanent "PROTÓTIPO — dados fictícios" banner** on every screen.

### 2.2 Recommended stack [ASSUMPTION — may be swapped, with a reason]
- Vite + React + TypeScript, React Router, Tailwind CSS.
- State in one store (Zustand or React context + reducer), **persisted to `localStorage`**, with a **"Repor dados de demonstração"** (reset demo data) button in a dev menu.
- Map: Leaflet + OpenStreetMap tiles, with zone perimeters as GeoJSON polygons in the seed data. If tiles can't load, show a static placeholder; the map must never block a flow.
- QR: any small QR-generation library. "Scanning" is simulated by typing or picking the code.
- No backend. Put all business rules in pure functions under `src/domain/` so they can be unit-tested (see §11).

### 2.3 Dev menu (mockup-only tools)
A floating "⚙ Demo" button, visible in every area, with:
- **Switch role / user** (any seed user).
- **Clock control**: show the simulated "now"; buttons "+15 min", "+1 h", "+1 dia", "Ir para a data da jornada". All deadlines (payment holds, jornada start) use this clock.
- **Network toggle**: "Online / Sem rede". It simulates offline mode for the field-day flow (§7.6).
- **Simulate payment events**: confirm a pending MB WAY payment; mark a bank transfer as received.
- **Reset demo data.**

### 2.4 Non-goals (do NOT build)
- Real authentication, registration, password recovery or email/SMS sending.
- Real payment-provider integration, invoices or tax calculations.
- Native mobile apps, push notifications, a real backend or a real database.
- Phase-2 features (§10): group bookings, waiting list, reviews, accommodation and extra services, institutional statistics integrations.
- Branding. The app name and visual identity are still open decisions; use the placeholder name **"Jornada"** with a neutral earthy palette (greens and browns) [ASSUMPTION].

### 2.5 Throwaway list (things production must rebuild)
- Auth: the fake login has no security.
- The data model is a flat in-browser store, with no real audit trail or concurrency handling.
- Payments, refunds and settlement are simulated.
- Offline sync is simulated with a toggle, not real service workers.
- Accessibility: aim for WCAG 2.2 AA (labels, focus, contrast), but nothing has been audited.
- The seed data is synthetic. Do not use real entity names, people, NIFs, IBANs or phone numbers.

---

## 3. Roles and permissions

Every user has an individual account. Permissions follow the role. Participation documents have a validity date and restricted access.

| Capability | Hunter | Entity (own zones only) | Admin |
|---|---|---|---|
| Search and see published jornadas | ✅ | ✅ (own) | ✅ |
| Apply / book / pay / cancel own booking | ✅ | — | — |
| Upload and see own documents | ✅ | — | — |
| See registrants' documents | — | ✅ only for bookings in their jornadas | ✅ |
| See the zone's **exact** meeting point and perimeter | Only with a **confirmed** booking for that zone | ✅ | ✅ |
| Create or edit zones and jornadas | — | ✅ (needs verified entity + validated zone) | ✅ (view; can suspend) |
| Run the lottery, accept/reject applications | — | ✅ | — |
| Check in attendance, validate harvest declarations | — | ✅ | — |
| Cancel a jornada | — | ✅ | ✅ |
| Declare harvest for own booking | ✅ | — | — |
| Verify entities and validate zones | — | — | ✅ |
| Commissions, refunds, complaints | — | Sees own financials | ✅ manages |
| Audit log | — | Own records | ✅ all |

**Exact-location rule:** before a booking is confirmed, the hunter sees only the municipality/region and an approximate area circle. After confirmation, they see the perimeter polygon and the meeting point.

---

## 4. Domain model

Field names are suggestions; labels shown in the UI are in pt-PT.

### 4.1 Entities
- **User** `{id, role: 'hunter'|'entity'|'admin', name, email, phone, entityId?}`
- **HunterProfile** `{userId, nif, licenceNumber, licenceValidUntil, insuranceValidUntil, municipalityOfResidence, associationMemberOf: entityId[]}`
- **Document** `{id, ownerUserId, type: 'carta_caçador'|'licença'|'seguro'|'outro', fileName, validUntil, uploadedAt}`: a mock upload that stores the file name only.
- **ManagingEntity** `{id, name, type: 'municipal'|'turística', nif, contact, verificationStatus: 'pendente'|'verificada'|'rejeitada', iban (fake)}`
- **Zone** `{id, entityId, name, officialCode (e.g. "ZCM 1234"), type: 'municipal'|'turística', region, municipality, perimeter (GeoJSON), meetingPoint {lat,lng,description}, species[], modalities[], photos[], rules, access, includedServices[], validationStatus: 'pendente'|'validada'|'rejeitada'}`
- **Jornada** (hunt day) `{id, zoneId, season ("2026/2027"), species[], modality, date, startTime, endTime, slots, admissionCriteria: Criterion[], admissionMode: 'imediata'|'sorteio', applicationDeadline?, lotteryAt?, basePrice, cancellationPolicyText, limits (e.g. "máx. 2 javalis por caçador"), status}`
- **Application** (only for lottery jornadas) `{id, jornadaId, hunterId, priorityGroup, status: 'submetida'|'selecionada'|'não selecionada'|'expirada', drawPosition?}`
- **Booking** `{id, code (e.g. "JR-7K3Q9"), jornadaId, hunterId, basePrice, hunterFee, totalPaid, status, paymentMethod, holdExpiresAt, createdAt, cancelledAt?, cancelledBy?, resaleOfBookingId?}`
- **Payment** `{id, bookingId, method: 'mbway'|'transferência', amount, reference, status: 'pendente'|'confirmado'|'expirado', confirmedAt?}`
- **Attendance** `{bookingId, status: 'presente'|'ausente', checkedInAt, method: 'código'|'qr'}`
- **HarvestDeclaration** `{id, bookingId, entries: [{species, quantity}], zeroHarvest: boolean, location {lat,lng, source:'gps'|'mapa'}, declaredAt, syncStatus: 'local'|'sincronizado', validationStatus: 'declarado'|'validado'|'corrigido', validatedBy?, correction? {before, after, reason}}`
- **LedgerEntry** `{id, bookingId, type: 'pagamento'|'comissão_caçador'|'comissão_entidade'|'reembolso'|'penalização_entidade'|'retenção_plataforma'|'valor_entidade', amount, party: 'caçador'|'entidade'|'plataforma', at}`
- **Complaint** `{id, bookingId?, fromUserId, subject, text, status: 'aberta'|'em análise'|'resolvida', resolutionNote?}`
- **AuditLog** `{id, at, actorUserId, action, targetType, targetId, before?, after?}`: append-only. Write an entry for every booking, payment, cancellation, refund and harvest correction.

### 4.2 Status machines

**Jornada:** `rascunho → publicada → (inscrições fechadas | sorteio realizado) → completa (all slots taken) ↔ publicada → em curso (on the day) → concluída`. It can become `cancelada` from any state before `concluída`.

**Booking:**
```
pendente_pagamento ──(payment confirmed before hold expires)──▶ confirmada
pendente_pagamento ──(hold expires)──▶ expirada            [slot released]
confirmada ──(hunter cancels)──▶ cancelada_pelo_caçador   [slot goes to resale pool]
confirmada ──(entity cancels jornada)──▶ cancelada_pela_entidade
confirmada ──(check-in)──▶ presente ──(declaration)──▶ declarada ──(entity validates)──▶ validada
confirmada ──(jornada ends without check-in)──▶ ausente
```

**HarvestDeclaration:** `declarado` (by hunter) → `validado` (by entity) or `corrigido` (entity changes values with a mandatory reason; before/after kept in the audit log).

---

## 5. Business rules

### 5.1 Pricing and commissions (source p.10)
Both commissions are calculated on the **base price** (P) of each booking:
- Hunter fee = **5% × P**. The hunter pays **1.05 × P**.
- Entity commission = **5% × P**. The entity receives **0.95 × P**.
- Platform gross revenue = **10% × P**.

Example, P = 100 €: hunter pays **105,00 €**, entity receives **95,00 €**, platform keeps **10,00 €** (gross, before tax and payment costs).

Round to cents (half-up). Show all amounts in pt-PT format: `105,00 €`.

### 5.2 Payments (source p.6)
- **MB WAY:** the hunter enters a phone number and a payment request is "sent" to it. Confirmation is automatic from the payment provider; in the mockup, it auto-confirms after 5 seconds or through the dev menu.
- **Transferência bancária:** show the entity/platform IBAN (fake) and a **unique reference** that links the transfer to the booking. It stays `pendente` until the admin (or dev menu) marks it "Recebimento confirmado".
- **Slot hold:** while a payment is pending, the slot is blocked. If payment doesn't arrive before the deadline, the booking becomes `expirada` and the slot is free again. **[ASSUMPTION]** Hold deadlines: MB WAY **15 min**, transfer **48 h** (but never later than 24 h before the jornada starts; if less time is left, transfer is not offered). Keep these values as config constants.
- When payment is confirmed, the hunter gets a **booking code** and a **QR code** that encodes it.

### 5.3 Admission (source p.5)
Each jornada has admission criteria the hunter must meet before booking. **[ASSUMPTION]** Configurable criteria types:
- `licença_válida`: hunter licence valid on the jornada date.
- `seguro_válido`: insurance valid on the jornada date.
- `residente_município`: resident of a given municipality (a priority group, used for municipal zones).
- `sócio_entidade`: member of the managing entity (a priority group).

If a hard criterion (licence, insurance) fails, block the booking and say which document is missing or expired, with a link to upload it.

**Admission modes:**
- `imediata`: first come, first served. The hunter books directly while slots are free.
- `sorteio` (lottery): hunters apply before `applicationDeadline`. At `lotteryAt`, the entity clicks "Realizar sorteio". The draw is random but ordered by priority group (residents and members first, then others) [ASSUMPTION]. Selected applicants get a booking in `pendente_pagamento` with the normal hold. Unselected applicants are ordered as a numbered reserve list and are offered slots that free up, in order. Make the draw **seeded and reproducible** (store the seed) for auditability.

### 5.4 Cancellations and refunds (source p.11)
Generalised from the source table, where P is the base price:

| Situation | Hunter | Entity | Platform |
|---|---|---|---|
| **Entity cancels the jornada** | Full refund **1.05 P** | Receives 0, **pays a 0.025 P penalty** to the platform | Gets 0.025 P (penalty) |
| **Hunter cancels, slot NOT resold** | **No refund** | Receives **0.95 P** | Keeps **0.10 P** |
| **Hunter cancels, slot resold** | Refund **1.025 P** | Original booking's entity commission is cancelled, so the entity gets nothing from the original booking. The new booking pays the entity 0.95 P as normal. | Keeps **0.025 P** from the original booking, plus 0.10 P from the new one |

With P = 100 €, the mockup must show exactly: 105,00 € / 2,50 € · 0 € / 95,00 € / 10,00 € · 102,50 € / 2,50 €.

**Resale rules:**
- When a hunter cancels, the slot goes into a **resale pool** and becomes bookable again (labelled "Vaga de revenda").
- If several hunters cancelled the same jornada, resold slots are matched to the original cancellations **in order of cancellation (FIFO)**. The first one to cancel is the first to be refunded.
- **[ASSUMPTION]** A hunter can cancel up to the jornada start time. The outcome is settled when the slot is resold (refund 1.025 P right away) or at the jornada start if it hasn't been resold (no refund).
- Before cancelling, the hunter sees a confirmation dialog that explains both possible outcomes with the actual euro amounts.

### 5.5 Field day and harvest declarations (source p.7, p.9)
- **Attendance:** the entity confirms that the hunter is present by entering the booking code or "scanning" the QR. Allowed only on the jornada date.
- **Location:** the hunter's app identifies the zone and records the harvest location by **GPS** (simulated: "Usar localização atual" fills a point inside the perimeter) or by **tapping the map**.
- **Result:** species and quantities harvested. Show only the species allowed in that jornada, and warn (don't block) when a declared quantity exceeds the jornada limit.
- **Zero harvest is an explicit declaration** ("Declarar zero abates"). It must be stored and shown differently from "no declaration yet".
- **Offline:** when the network toggle is "Sem rede", saving a declaration stores it locally with `syncStatus: 'local'` and shows "Guardado no telemóvel — será enviado quando houver rede". When the toggle goes back to Online, pending declarations sync automatically and the status becomes "Sincronizado".
- **Declared vs. validated data stay separate.** Entity corrections keep the original values plus a mandatory reason.
- **[ASSUMPTION]** Declaration deadline: 48 h after the jornada ends. After that, a booking with attendance but no declaration counts as "Sem resposta".

### 5.6 Trust rules (source p.12)
- An entity must be **verified** by the admin, and each zone **validated**, before any jornada can be published. Until then, show a "Pendente de validação" banner and disable publishing.
- Documents and exact locations are visible only to the roles listed in §3.
- Write a history entry to the AuditLog for every change to bookings, payments and results.
- Show statistics only as aggregates, never per named hunter, outside the entity's own operations views.

---

## 6. Hunter app (mobile layout)

Bottom navigation: **Pesquisar · Reservas · Jornada (field day) · Perfil**.

| ID | Screen | Must contain | Key action |
|---|---|---|---|
| H-01 | Pesquisa / Descoberta | Filters: espécie, região, data (range), modalidade, preço total (range). Results as cards: zone name, region, date, species chips, modality, **total price (1.05 P)**, available slots, admission mode badge ("Sorteio" / "Reserva imediata"). Toggle between list and map. Empty state: "Sem jornadas para estes filtros" plus a "Limpar filtros" button. | Open a jornada |
| H-02 | Página da zona | Entity name and type, approximate area on the map (exact only after confirmation), species, modalities, photos (placeholders), rules, access, included services, the zone's upcoming jornadas | Pick a jornada |
| H-03 | Detalhe da jornada | Season, species, date and times, slots free/total, admission criteria with ✅/❌ for the current hunter, **price breakdown** (base price, plataforma 5%, total), cancellation conditions, limits, status | "Reservar" or "Candidatar-me ao sorteio" |
| H-04 | Admissão | Checklist of criteria against the hunter's documents. Missing/expired documents link to H-10. For lotteries: priority group shown, plus the application deadline and draw date | Submit application or continue to payment |
| H-05 | Pagamento | Summary + method choice. **MB WAY:** phone field, then a "Pedido enviado — aprove na app MB WAY" state with a countdown. **Transferência:** IBAN, amount, unique reference, deadline and countdown. | Pay |
| H-06 | Reserva confirmada | Booking code, QR, jornada summary, **exact meeting point and perimeter now visible**, "Adicionar ao calendário" (mock) | — |
| H-07 | As minhas reservas | Tabs: Próximas · Pendentes · Candidaturas · Histórico. Each item shows its status chip | Open a booking |
| H-08 | Detalhe da reserva | Status timeline (created, paid, checked in, declared, validated), payment details, QR, "Cancelar reserva" (with the §5.4 explanation dialog), "Abrir reclamação" | Cancel / complain |
| H-09 | Jornada no terreno | Available on the jornada day for a confirmed booking: shows the QR for check-in, the map with the hunter's position, and "Registar resultado", which opens the harvest form (species stepper per allowed species, location by GPS or map, "Zero abates" option). Shows the offline badge and the sync queue. | Declare |
| H-10 | Perfil e documentos | Personal data, licence and insurance with validity dates (red when expired), uploads (mock), municipality, memberships | Upload document |

**Hunter acceptance criteria**
- **AC-H1** Given jornadas in the seed, when I filter by species "Perdiz-vermelha" and region "Alentejo", then only matching published jornadas with free slots or open applications are listed, with the total price including the 5% fee.
- **AC-H2** Given my insurance expired before the jornada date, when I open admission, then booking is blocked and the insurance row says "Seguro expirado em DD/MM/AAAA" with a link to upload a new one.
- **AC-H3** Given I choose MB WAY, when the payment is confirmed within 15 minutes, then the booking becomes "Confirmada" and I see a booking code and QR.
- **AC-H4** Given I choose transfer and the clock passes the deadline without the payment being marked received, then the booking becomes "Expirada" and the slot count goes back up by 1.
- **AC-H5** Given a confirmed booking at 100 € base price, when I cancel, then the dialog shows "Se a vaga for revendida: reembolso de 102,50 €. Se não for revendida: sem reembolso."
- **AC-H6** Given I'm offline on the jornada day, when I save a declaration of 0 abates, then it's stored as "Zero abates — guardado no telemóvel", and it syncs when I go back online.
- **AC-H7** Before my booking is confirmed, the exact meeting point and perimeter are never shown.

---

## 7. Entity portal (desktop layout)

Side navigation: **Painel · Zonas · Jornadas · Inscritos · Terreno · Revenda · Financeiro · Relatórios · Histórico**. A zone selector at the top lets an entity that manages several zones switch between them.

| ID | Screen | Must contain |
|---|---|---|
| E-01 | Painel | Today's and the next 7 days' jornadas, slots filled/total, pending payments, declarations awaiting validation, alerts (expiring holds, unvalidated zone) |
| E-02 | Zonas | List of zones with validation status. Zone editor: identification, official code, type, map with the perimeter (draw or upload GeoJSON; in the mockup, editing the seed polygon is enough), meeting point, species, modalities, photos, rules, access, services |
| E-03 | Jornadas | **Calendar view** (month) and list view. "Nova jornada" form: season, species, modality, date/times, slots, base price (shows the live calculation: hunter pays X, entity receives Y), admission mode and criteria, application deadline/lottery date, cancellation text, limits. Actions: publish, edit, cancel (with a confirmation that shows the penalty: "Será cobrada uma penalização de 2,50 € por reserva"). |
| E-04 | Inscritos | Per jornada: registrants and applicants, booking status, payment status, documents (view, with validity), priority group. For lotteries: "Realizar sorteio" button, results list with draw positions, then the reserve list. |
| E-05 | Terreno (Presenças e abates) | Check-in by typing a code or using the "Ler QR" simulation. Attendance list (present / absent / not yet). Declarations table: hunter, species and quantities, zero harvest, location, sync time. Actions "Validar" and "Corrigir" (mandatory reason). Missing declarations are clearly flagged as "Sem resposta", distinct from "Zero abates". |
| E-06 | Cancelamentos e revenda | Cancelled bookings in FIFO order, which were resold and to whom, refund amounts, open resale slots |
| E-07 | Financeiro | Received vs pending payments; commissions; amounts receivable (net per jornada); refunds; **per-booking statement** (all LedgerEntries for a booking); "Exportar CSV" (a real client-side CSV download) |
| E-08 | Relatórios | Basic reports (source p.9 indicators, own zones only): harvest by species and season, occupancy %, value transacted, attendance, declaration coverage (declared / validated / zero / no answer) |
| E-09 | Histórico | AuditLog filtered to the entity's own records |

**Entity acceptance criteria**
- **AC-E1** Given my entity is "pendente", when I open Jornadas, then "Publicar" is disabled and a banner explains that the admin must first verify the entity.
- **AC-E2** Given a lottery jornada with 12 applicants for 8 slots (4 residents), when I run the draw, then all 4 residents are selected first, 4 others are selected at random, the remaining 4 get reserve positions 1–4, and the draw seed is logged.
- **AC-E3** Given a hunter with a confirmed booking, when I enter their booking code on the jornada day, then they are marked "Presente". On another day, the action is refused with an explanation.
- **AC-E4** Given a declaration of 3 perdizes, when I correct it to 2 with the reason "Contagem no ponto de encontro", then both values and the reason appear in the history and the status is "Corrigido".
- **AC-E5** Given I cancel a jornada with 6 confirmed bookings at 100 €, then each hunter is refunded 105,00 €, my financial page shows 6 × 2,50 € = 15,00 € in penalties, and the bookings show "Cancelada pela entidade".
- **AC-E6** "Exportar CSV" downloads a file with one row per booking: code, hunter, jornada, base price, hunter fee, entity commission, net to entity, status, refund.

---

## 8. Admin backoffice (desktop layout)

| ID | Screen | Must contain |
|---|---|---|
| A-01 | Visão geral | Platform totals: active entities, published jornadas, bookings by status, transacted value, gross platform revenue (commissions + penalties + retentions) |
| A-02 | Entidades e zonas | Verification queue: entity data and documents, approve/reject with reason. Zone validation queue: map perimeter check, approve/reject. Suspend an entity. |
| A-03 | Pagamentos | Pending bank transfers with their reference: "Confirmar recebimento". Expired holds. |
| A-04 | Comissões e reembolsos | Ledger across entities with filters, refunds to process ("Marcar como reembolsado"), penalties |
| A-05 | Reclamações | Complaint list, detail with the linked booking, status changes, resolution note |
| A-06 | Estatísticas | Aggregated indicators from §9 across all entities, with the disclaimer "Os dados descrevem as entidades aderentes, não todo o país." |
| A-07 | Auditoria | Full AuditLog with filters (actor, action, target, date) |

**Admin acceptance criteria**
- **AC-A1** Given a pending entity, when I approve it, then that entity's user can publish jornadas for validated zones, and the approval is in the audit log.
- **AC-A2** Given a pending transfer with reference "JR-7K3Q9-T", when I confirm receipt before the hold expires, then the booking becomes "Confirmada".

---

## 9. Statistics (source p.9)

| Data collected | Indicator |
|---|---|
| Species, date, results | Harvest by species and season |
| Attendance and duration | Hunting effort and results per participant |
| Zone and location | Territorial distribution (map heat or points per region) |
| Slots, bookings, price | Occupancy and value transacted |
| Declaration status | Coverage and quality of the information |

Rules: show declared and validated figures separately; count **zero harvest** separately from **no answer**; label every chart with its scope (own zones vs. all participating entities).

---

## 10. Phase 1 vs later (source p.13)

**In the mockup (phase 1):** profiles and zone management · calendar, slots and prices · admission, bookings and payments · cancellations and refunds · attendance and harvest records · map and offline recording · basic reports.

**Later — do not build:** group bookings · waiting list and reviews · accommodation and additional services · institutional statistics integrations.

---

## 11. Seed data and demo scenarios

### 11.1 Synthetic seed (minimum)
- **Users:** 1 admin; 3 entity users (2 verified entities, 1 pending); 6 hunters, including one with expired insurance, two residents of the municipal zone's municipality and one member of the tourist entity.
- **Entities:** "Câmara Municipal de Vale Fictício" (municipal, verified) · "Herdade do Monte Inventado, Lda." (tourist, verified) · "Associação Caça Serra Exemplo" (municipal, **pending**).
- **Zones (5):** spread over Alentejo, Beira Interior, Trás-os-Montes and Ribatejo, with simple polygons near real coordinates. One zone is still pending validation.
- **Species:** perdiz-vermelha, coelho-bravo, lebre, javali, veado, tordo, pombo-torcaz, galinhola.
- **Modalities:** caça de salto, batida, montaria, espera, aproximação.
- **Jornadas (≥ 15):** season 2026/2027, spread over the next 8 weeks from the simulated "now". Include: base prices from 40 € to 450 €; at least 2 lotteries (one with more applicants than slots); 1 that is completely full; 1 **today** (for the field-day demo); 2 in the past with mixed declarations (validated, corrected, zero harvest, no answer) so that reports show data.
- **Bookings:** in every status from §4.2, including a pending transfer and a booking cancelled by a hunter that has already been resold.

### 11.2 End-to-end demo scenarios (the mockup is done when all of these work)
1. **Book and pay:** Hunter Ana searches for perdiz in Alentejo, opens a 100 € jornada, passes admission, pays by MB WAY, and receives code + QR. The exact meeting point appears.
2. **Transfer expiry:** Hunter Bruno picks a transfer and does not pay. The demo clock jumps 48 h, the booking expires and the slot is free.
3. **Lottery:** Entity runs the draw on an oversubscribed jornada. Residents are selected first, the reserve list is created and selected hunters must pay within the hold.
4. **Cancel with resale:** Ana cancels. Bruno books the resale slot. Ana sees a 102,50 € refund. The entity statement shows the original commission cancelled and 95,00 € from Bruno's booking. Platform: 2,50 € + 10,00 €.
5. **Cancel without resale:** Another hunter cancels and nobody rebooks. At the jornada start: no refund, entity 95,00 €, platform 10,00 €.
6. **Entity cancels:** The entity cancels a jornada with confirmed bookings. Every hunter gets 105,00 € back, and a 2,50 € penalty per booking is charged to the entity.
7. **Field day offline:** On today's jornada, the entity checks Ana in by QR. Ana switches to "Sem rede", declares 2 perdizes by GPS and goes back online. The declaration syncs and the entity validates it.
8. **Zero vs no answer:** On a past jornada, the report shows hunters with "Zero abates" separately from "Sem resposta".
9. **Onboarding:** The admin approves the pending entity and validates its zone. That entity then publishes its first jornada, which appears in hunter search.

### 11.3 Required tests
Unit tests (Vitest) for `src/domain/`: price/commission calculation, all three cancellation cases including multi-cancellation FIFO resale, hold expiry, lottery priority ordering with a fixed seed, and harvest declaration status rules. Each must reproduce the numbers in §5.1 and §5.4 exactly.

---

## 12. Assumptions and open decisions

### Assumptions made in this document (please confirm or change)
| # | Assumption | Where |
|---|---|---|
| A1 | Mockup is one web app with a role switcher; hunter area uses a mobile layout | §2.1 |
| A2 | Stack: Vite + React + TS + Tailwind + Leaflet, state in localStorage | §2.2 |
| A3 | Placeholder name "Jornada", neutral earthy palette | §2.4 |
| A4 | Hold deadlines: MB WAY 15 min, transfer 48 h (and not later than 24 h before the jornada) | §5.2 |
| A5 | Admission criteria types and lottery priority groups (residents/members first) | §5.3 |
| A6 | Hunter can cancel until the jornada start; settlement happens at resale or at the start | §5.4 |
| A7 | Harvest declaration deadline: 48 h after the jornada | §5.5 |
| A8 | UI language pt-PT only; this spec is written in English | — |

### Open decisions from the source (p.15). They don't block the mockup.
- App name and visual identity.
- Payment provider and the payout timing to entities.
- Contract conditions and tax treatment, including how commissions apply to municipal zones (source p.10: "por validar").
- Pilot entities, budget and timeline.

---

## 13. Definition of done
- [ ] All screens H-01…H-10, E-01…E-09 and A-01…A-07 exist and are reachable from the navigation.
- [ ] All acceptance criteria AC-H1…H7, AC-E1…E6 and AC-A1…A2 pass when checked by hand.
- [ ] All 9 demo scenarios in §11.2 run end to end, starting from "Repor dados de demonstração".
- [ ] Domain unit tests (§11.3) pass.
- [ ] Every amount shown matches §5 to the cent, in pt-PT format.
- [ ] No real personal data, IBANs or NIFs; the "PROTÓTIPO" banner is on every screen.
- [ ] The README explains how to run the app (`npm install && npm run dev`), the demo users and the dev menu.
