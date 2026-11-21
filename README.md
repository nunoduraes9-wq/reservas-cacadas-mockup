# Jornada: mockup de reservas de caçadas

Mockup clicável e descartável de uma plataforma de reservas para zonas de caça municipais e turísticas em Portugal. Tem três áreas: a **app do caçador** (layout de telemóvel), o **portal da entidade** e o **backoffice de administração**. Tudo corre no navegador, com dados fictícios. Não há backend: os pagamentos e a leitura de documentos são simulados. O mapa das zonas de caça oficiais vem do serviço público do ICNF.

- Especificação: [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md)
- Decisões tomadas durante a construção: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Guião de teste com caçadores e gestores: [`docs/GUIAO_TESTE.md`](docs/GUIAO_TESTE.md)
- Casos de uso (PlantUML): [`docs/casos-de-uso/`](docs/casos-de-uso/)
- Caderno de arquitetura do produto real (Docker, Terraform, CI/CD, segurança): [`docs/arquitetura/`](docs/arquitetura/)

## Como correr

É preciso o Node.js 18 ou mais recente.

```bash
npm install && npm run dev
```

Depois abra http://localhost:5173.

**No telemóvel:** o servidor de desenvolvimento também está acessível na rede local (`npm run dev:phone` faz o mesmo). Ligue o telemóvel à mesma rede Wi-Fi, descubra o endereço do PC com `ipconfig` ("Endereço IPv4", por exemplo `192.168.1.20`) e abra `http://<esse-endereço>:5173` no telemóvel. O Windows pode pedir para permitir o Node.js na firewall: permita nas redes privadas.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (também acessível na rede local) |
| `npm run dev:phone` | O mesmo, com `--host` explícito |
| `npm test` | Testes Vitest do domínio (`src/domain/*.test.ts`) |
| `npm run build` | Verificação de tipos e build de produção |
| `docker compose up --build` | Constrói a imagem (com os testes) e serve o mockup em http://localhost:8080 |

O estado fica guardado em `localStorage` (chave `jornada-mockup-v4`; os filtros da pesquisa ficam em `sessionStorage`, por utilizador). Use **Demo > Repor dados de demonstração** para recomeçar a partir dos dados de exemplo.

## Utilizadores de demonstração

O ecrã inicial é um login fictício: basta clicar num utilizador. Também pode trocar de utilizador a qualquer momento no menu Demo.

| Perfil | Utilizador | Notas |
|---|---|---|
| Caçador | **Ana Lopes Exemplo** | Documentos válidos; tem reserva na jornada de hoje (Ribeira Fictícia) |
| Caçador | **Bruno Teste Silva** | Documentos válidos; sem amigos até sincronizar os contactos |
| Caçador | **Carla Modelo Santos**, **Diogo Amostra Costa** | Residentes em Vale Fictício (grupo de prioridade no sorteio) |
| Caçador | **Eduardo Fictício Rocha** | Seguro **expirado** a 10/11/2026 (reserva bloqueada) |
| Caçador | **Filipa Demo Marques** | Sócia da Herdade do Monte Inventado; transferência pendente `JR-7K3Q9-T` |
| Caçador | Gonçalo … Olga (mais 8) | Caçadores extra para o sorteio ter 12 candidatos |
| Entidade | **Marta Gestora** | Câmara Municipal de Vale Fictício (municipal, validada, 2 zonas) |
| Entidade | **Rui Gestor** | Herdade do Monte Inventado, Lda. (turística, validada, 2 zonas) |
| Entidade | **Sofia Gestora** | Associação Caça Serra Exemplo (**pendente**; a sua zona também) |
| Administração | **Administração Jornada** | Backoffice |

Todos os nomes, NIF, IBAN, telefones e emails são fictícios.

## O menu Demo

O botão flutuante no canto inferior direito está em todos os ecrãs.

- **Utilizador:** trocar de perfil ou de utilizador.
- **Relógio simulado:** o "agora" simulado (começa a quinta-feira, 19/11/2026 07:30, e corre em tempo real). Botões: `+15 min`, `+1 h`, `+1 dia`, `+48 h`, pausa/retomar. Escolha uma jornada e use **Ir para a data da jornada (início)** ou **Fim**. Todos os prazos são processados por ordem: retenções de pagamento, confirmação automática do MB WAY, resolução da revenda no início, ausências no fim.
- **Rede:** `Online` / `Sem rede`. A app também segue a rede real do telemóvel. Sem rede, reservar, pagar, cancelar, carregar documentos e publicar ficam bloqueados (com aviso); as declarações de abates ficam na fila do telemóvel e sincronizam quando volta a haver rede.
- **Pagamentos:** "Confirmar MB WAY automaticamente após 5 s" ligado/desligado. Qualquer pagamento pendente pode ser confirmado à mão ("Confirmar" para MB WAY, "Recebida" para transferência).
- **Repor dados de demonstração:** volta aos dados de exemplo.

## Os 9 cenários de demonstração (§11.2)

Comece cada um com **Repor dados de demonstração**.

1. **Reservar e pagar.** Ana > Pesquisar, toque em *Perdiz-vermelha* na fila de espécies, depois Filtros > Região *Alentejo* > ZCM de Vale Fictício 26/11 (105,00 €) > Reservar > Continuar > MB WAY > Pagar. Ao fim de cerca de 5 s: código e QR, e aparecem o ponto de encontro e o perímetro exatos.
2. **Transferência expirada.** Bruno > mesma jornada > Transferência bancária > Pagar. No menu Demo, `+48 h`. A reserva aparece como "Expirada" e as vagas livres voltam de 7 para 8.
3. **Sorteio.** Marta > Inscritos > jornada de 22/11 (sorteio) > Realizar sorteio. Os 4 residentes saem primeiro, depois outros 4, e os 4 suplentes ficam numerados de 1 a 4. A semente é mostrada e registada. Diogo > Reservas > Candidaturas > Pagar.
4. **Cancelar com revenda.** Depois do cenário 1: Ana > Reservas > a reserva > Cancelar reserva (a confirmação mostra os resultados 102,50 € / sem reembolso). O Bruno reserva a mesma jornada ("Vaga de revenda"). A Ana vê "Reembolso: 102,50 €". Em Marta > Financeiro > Extrato por reserva: a reserva da Ana mostra entidade 0,00 € e plataforma 2,50 €; a do Bruno mostra 95,00 € e 10,00 €.
5. **Cancelar sem revenda.** Carla > a sua reserva de 29/11 (Ribeira Fictícia) > Cancelar. Demo: escolha essa jornada > Ir para a data da jornada. Resultado: "Não revendida", sem reembolso, entidade 95,00 €, plataforma 10,00 €.
6. **A entidade cancela.** Marta > Jornadas > Lista > 01/12 (Lebre, feriado, esgotada, 6 reservas) > Cancelar. A confirmação anuncia uma penalização de 2,50 € por reserva (15,00 € no total). Depois: 6 reembolsos de 105,00 € e "Cancelada pela entidade". Financeiro > "Penalizações por jornadas canceladas" mostra 6 × 2,50 € = 15,00 €.
7. **Terreno sem rede.** Marta > Terreno (jornada de hoje) > Ler QR > Ana. Ana > Demo `Sem rede` > Jornada > Registar resultado > 2 perdizes > Usar localização atual > Guardar ("Guardado no telemóvel…"). Demo `Online` > "Sincronizado". Marta > Terreno > Validar.
8. **Zero abates vs sem resposta.** Marta > Terreno (jornada de 05/11) ou Relatórios. "Zero abates" (Carla) e "Sem resposta" (Diogo) aparecem em linhas e contagens separadas.
9. **Adesão.** Sofia > Jornadas: aparece a faixa e "Publicar" está desativado. Administração > Entidades e zonas > Aprovar *Associação Caça Serra Exemplo* e Validar *ZCM da Serra Exemplo*. Sofia > Jornadas > Publicar o rascunho. Ana > Pesquisar, *Javali* / *Trás-os-Montes*: a jornada aparece.

## Mais para experimentar

Comece com **Repor dados de demonstração**.

- **Pesquisa com várias coisas ao mesmo tempo.** Toque em *Galinhola* e *Javali* na fila de espécies e, em Filtros, em *Alentejo* e *Beira Interior*. Aparecem as jornadas de qualquer uma das espécies em qualquer uma das regiões.
- **Reservar para amigos, com almoço.** Bruno > Perfil > Amigos > Sincronizar contactos (no PC usa uma agenda de exemplo; no Android abre a agenda verdadeira). Depois, jornada de 26/11 > Reservar > Continuar > marque a Ana e a Carla e o almoço para quem quiser. Um só pagamento e uma senha para cada um. O Eduardo aparece bloqueado (seguro caducado).
- **Preço para residentes.** A jornada de coelho-bravo de 17/12 (Vale Fictício) custa 52,50 € ao público e 31,50 € a residentes: compare a Ana com a Carla.
- **Documentos lidos sozinhos.** Eduardo > a jornada de 26/11 diz "Atualize a licença ou o seguro". Perfil > Carregar documento > Seguro > exemplo *caducado* (rejeitado) e depois *válido* (verificado, com a validade lida do documento). A reserva fica disponível.
- **Mapa do ICNF.** Em qualquer mapa, ligue "Zonas de caça (ICNF)" e toque numa zona para ver o nome e o número de processo. Marta > Zonas > Nova zona: aproxime o mapa até uma zona (limites a castanho) e clique dentro dela, ou escreva "Alenquer" em *Procurar a zona no ICNF*. O nome, o processo, o tipo e o perímetro oficial ficam preenchidos; a seguir, um clique no mapa põe o ponto de encontro.
- **Preços e extras da entidade.** Marta > Jornadas > Nova jornada > "Preços próprios e extras".
- **Sugestões.** Caçador > Perfil > Reclamações e sugestões; entidade > Sugestões. A administração responde em Reclamações e sugestões.

## Mapa do código

```
src/domain/     regras de negócio puras (com testes unitários)
  money.ts        cêntimos, arredondamento metade para cima, formato pt-PT
  pricing.ts      comissões de 5 % + 5 %, liquidações da §5.4, revenda por ordem
  holds.ts        prazos de retenção do MB WAY e da transferência
  lottery.ts      sorteio com semente, ordenado por prioridade
  harvest.ts      validação das declarações, correções, zero abates vs sem resposta
  engine.ts       todas as mudanças de estado (reservas, pagamentos, movimentos, histórico, relógio)
  seed.ts         dados fictícios, gerados correndo o motor
  domain.test.ts  testes da §11.3, incluindo os 9 cenários ao nível das regras
src/store/      store Zustand guardado em localStorage
src/hunter/     H-01…H-10 (moldura de telemóvel)
src/entity/     E-01…E-09
src/admin/      A-01…A-07
src/ui/         componentes partilhados, mapa Leaflet, camada e consultas do ICNF (icnf.ts), menu de demonstração, sugestões, estatísticas, histórico
docs/           requisitos, decisões, guião de teste, casos de uso, caderno de arquitetura
Dockerfile      imagem do mockup (build com testes + nginx); .github/workflows/ci.yml corre a CI
```

## Créditos

Desenhos dos animais: [game-icons.net](https://game-icons.net) (CC BY 3.0; Lorc, Delapouite e outros), através de `react-icons`. A perdiz e o faisão foram desenhados para este mockup.

## O que não é real (§2.5)

A autenticação, os pagamentos, os reembolsos, a liquidação e a leitura de documentos são simulados. Os dados não têm histórico real de alterações nem controlo de concorrência. A acessibilidade segue as práticas WCAG 2.2 AA (etiquetas, foco visível, contraste), mas não foi auditada. Os mosaicos do OpenStreetMap carregam da internet: se falharem, as formas continuam a ser desenhadas sobre um fundo simples e aparece um aviso.
