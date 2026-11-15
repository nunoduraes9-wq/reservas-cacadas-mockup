# Jornada: hunting-reservations mockup

A clickable, throwaway mockup of a booking platform for Portuguese municipal and tourist hunting zones (*zonas de caça municipais e turísticas*). It has three areas: the **hunter app** (mobile layout), the **entity portal** and the **admin backoffice**. Everything runs in the browser on synthetic data. There is no backend, and payments, maps and offline mode are simulated.

- Specification: [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md)
- Decisions taken during the build: [`docs/DECISIONS.md`](docs/DECISIONS.md)

## Run it

You need Node.js 18 or later.

```bash
npm install && npm run dev
```

Then open http://localhost:5173.

**On a phone:** the dev server also listens on the local network (`npm run dev:phone` does the same). Connect the phone to the same Wi-Fi, find the PC's address with `ipconfig` ("IPv4 Address", e.g. `192.168.1.20`) and open `http://<that-address>:5173` on the phone. Windows may ask to allow Node.js through the firewall: allow it on private networks.

| Command | What it does |
|---|---|
| `npm run dev` | Development server (also reachable from the local network) |
| `npm run dev:phone` | Same, with `--host` explicit |
| `npm test` | Vitest domain tests (`src/domain/*.test.ts`) |
| `npm run build` | Type-check and production build |

State is saved in `localStorage` (key `jornada-mockup-v1`). Use **⚙ Demo → Repor dados de demonstração** to start again from the seed.

## Demo users

The start screen is a fake login: click any user. You can also switch user at any time from the ⚙ Demo menu.

| Role | User | Notes |
|---|---|---|
| Hunter | **Ana Lopes Exemplo** | Valid documents; booked on today's jornada (Ribeira Fictícia) |
| Hunter | **Bruno Teste Silva** | Valid documents |
| Hunter | **Carla Modelo Santos**, **Diogo Amostra Costa** | Residents of Vale Fictício (lottery priority group) |
| Hunter | **Eduardo Fictício Rocha** | Insurance **expired** on 10/11/2026 (booking blocked) |
| Hunter | **Filipa Demo Marques** | Member of Herdade do Monte Inventado; pending transfer `JR-7K3Q9-T` |
| Hunter | Gonçalo … Olga (8 more) | Extra hunters so the lottery has 12 applicants |
| Entity | **Marta Gestora** | Câmara Municipal de Vale Fictício (municipal, verified, 2 zones) |
| Entity | **Rui Gestor** | Herdade do Monte Inventado, Lda. (tourist, verified, 2 zones) |
| Entity | **Sofia Gestora** | Associação Caça Serra Exemplo (**pending**; its zone is pending too) |
| Admin | **Administração Jornada** | Backoffice |

All names, NIFs, IBANs, phones and e-mails are fictitious.

## The ⚙ Demo menu

The floating button at the bottom right is on every screen.

- **Utilizador:** switch role or user.
- **Relógio simulado:** the simulated "now" (it starts at 16/11/2026 07:30 and runs in real time). Buttons: `+15 min`, `+1 h`, `+1 dia`, `+48 h`, pause/resume. Pick a jornada and use **Ir para a data da jornada (início)** or **Fim**. Every deadline is processed in order: payment holds, MB WAY auto-confirm, resale settlement at the start, absences at the end.
- **Rede:** `Online` / `Sem rede`. Hunter declarations made offline wait in the phone's queue and sync when you go back online.
- **Pagamentos:** "Confirmar MB WAY automaticamente após 5 s" on/off. Every pending payment can be confirmed by hand ("Confirmar" for MB WAY, "Recebida" for a transfer).
- **Repor dados de demonstração:** reset to the seed.

## The 9 demo scenarios (§11.2)

Start each one with **Repor dados de demonstração**.

1. **Book and pay.** Ana → Pesquisar, Espécie *Perdiz-vermelha*, Região *Alentejo* → ZCM de Vale Fictício 21/11 (105,00 €) → Reservar → Continuar para pagamento → MB WAY → Pagar. After about 5 s: code + QR, and the exact meeting point and perimeter appear.
2. **Transfer expiry.** Bruno → same jornada → Transferência bancária → Pagar. ⚙ Demo `+48 h`. The booking shows "Expirada" and the free slots go back from 7 to 8.
3. **Lottery.** Marta → Inscritos → jornada 22/11 (sorteio) → Realizar sorteio. The 4 residents are drawn first, then 4 others, and 4 reserves are numbered 1–4. The seed is shown and logged. Diogo → Reservas → Candidaturas → Pagar.
4. **Cancel with resale.** After scenario 1: Ana → Reservas → the booking → Cancelar reserva (the dialog shows the 102,50 € / no-refund outcomes). Bruno books the same jornada ("Vaga de revenda"). Ana sees "Reembolso: 102,50 €". In Marta → Financeiro → Extrato por reserva: Ana's booking shows entity 0,00 € and platform 2,50 €; Bruno's shows 95,00 € and 10,00 €.
5. **Cancel without resale.** Carla → her 24/11 booking (Ribeira Fictícia) → Cancelar. ⚙ Demo: pick that jornada → Ir para a data da jornada. The result: "Não revendida", no refund, entity 95,00 €, platform 10,00 €.
6. **Entity cancels.** Marta → Jornadas → Lista → 28/11 (Lebre, full, 6 bookings) → Cancelar. The dialog announces a 2,50 € penalty per booking (15,00 € in total). Afterwards: 6 × 105,00 € refunds and "Cancelada pela entidade". Financeiro → "Penalizações por jornadas canceladas" shows 6 × 2,50 € = 15,00 €.
7. **Field day offline.** Marta → Terreno (today's jornada) → 📷 Ler QR → Ana. Ana → ⚙ Demo `Sem rede` → Jornada → Registar resultado → 2 perdizes → Usar localização atual → Guardar ("Guardado no telemóvel…"). ⚙ Demo `Online` → "Sincronizado". Marta → Terreno → Validar.
8. **Zero vs no answer.** Marta → Terreno (jornada 02/11) or Relatórios. "Zero abates" (Carla) and "Sem resposta" (Diogo) are separate rows and separate counts.
9. **Onboarding.** Sofia → Jornadas: banner shown, "Publicar" disabled. Admin → Entidades e zonas → Aprovar *Associação Caça Serra Exemplo* and Validar *ZCM da Serra Exemplo*. Sofia → Jornadas → Publicar the draft. Ana → Pesquisar, *Javali* / *Trás-os-Montes*: it is listed.

## Code map

```
src/domain/     pure business rules (unit-tested)
  money.ts        cents, half-up rounding, pt-PT formatting
  pricing.ts      5 % + 5 % commissions, §5.4 settlements, FIFO matching
  holds.ts        MB WAY / transfer hold deadlines
  lottery.ts      seeded, priority-ordered draw
  harvest.ts      declaration validation, corrections, zero vs no answer
  engine.ts       every state transition (bookings, payments, ledger, audit, clock)
  seed.ts         synthetic data, replayed through the engine
  domain.test.ts  §11.3 tests, including all 9 scenarios at the rule level
src/store/      Zustand store persisted to localStorage
src/hunter/     H-01…H-10 (mobile frame)
src/entity/     E-01…E-09
src/admin/      A-01…A-07
src/ui/         shared components, Leaflet map, demo menu, stats, audit table
```

## Not real (throwaway list, §2.5)

Authentication, payments, refunds, settlement and offline sync are simulated. The data store has no real audit trail or concurrency control. Accessibility follows WCAG 2.2 AA practices (labels, focus rings, contrast) but has not been audited. OpenStreetMap tiles load from the internet: if they fail, the shapes are still drawn on a plain background and a notice appears.
