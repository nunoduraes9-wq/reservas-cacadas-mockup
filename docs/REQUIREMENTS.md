# Plataforma de reservas de caçadas: requisitos do mockup

> **Fonte:** "Projeto da App — Plataforma de reservas de caçadas" (outubro de 2026, 15 páginas).
> **Objetivo deste documento:** especificação completa e pronta a construir de um **mockup clicável e funcional**, que se consiga implementar sem precisar de fazer mais perguntas.
> **Estado:** v0.2 · 2026-11-15 · os pontos marcados **[PRESSUPOSTO]** não constam da fonte e foram decididos aqui para que o mockup pudesse ser construído. Podem ser alterados à vontade e estão listados de novo na §12.

---

## 1. O produto num parágrafo

Uma plataforma aberta às entidades gestoras de **zonas de caça municipais e turísticas** em Portugal. O **caçador** encontra uma caçada, é admitido, reserva e paga um lugar, e regista o resultado no mesmo serviço. A **entidade gestora** publica as suas zonas e jornadas e gere inscrições, pagamentos, presenças e resultados. O **administrador** valida as entidades e acompanha a operação (comissões, reembolsos e reclamações). Como efeito secundário, a plataforma gera dados estruturados sobre a atividade cinegética.

| Para | Valor |
|---|---|
| Caçador | Oferta organizada por espécie, data, localização e preço |
| Entidade gestora | Gestão de jornadas, inscrições, pagamentos e resultados |
| Setor | Dados estruturados para acompanhar a atividade cinegética |

## 2. Âmbito do mockup

### 2.1 O que é o mockup
- **Fidelidade F3: funcional, com dados sintéticos.** Os fluxos funcionam de verdade no navegador: o estado muda, os totais são calculados e os estados avançam. Mas nada chega a um servidor, a um prestador de pagamentos ou a um serviço de mapas reais.
- **Uma única aplicação web com três áreas**, escolhidas num **seletor de perfil** num ecrã de login fictício:
  - **App do caçador:** layout de telemóvel (360–430 px de largura). No computador, aparece dentro de uma moldura de telemóvel centrada. Representa as futuras apps Android/iOS.
  - **Portal da entidade:** layout de computador (≥1024 px), também utilizável em tablet.
  - **Backoffice de administração:** layout de computador.
- **Uma faixa permanente "Protótipo · dados fictícios"** em todos os ecrãs.

### 2.2 Tecnologia recomendada [PRESSUPOSTO: pode ser trocada, com justificação]
- Vite + React + TypeScript, React Router e Tailwind CSS.
- Estado num único store (Zustand, ou React context + reducer), **guardado em `localStorage`**, com um botão **"Repor dados de demonstração"** no menu de demonstração.
- Mapa: Leaflet com mosaicos do OpenStreetMap, e os perímetros das zonas como polígonos GeoJSON nos dados de exemplo. Se os mosaicos não carregarem, mostra-se uma imagem de substituição; o mapa nunca pode bloquear um fluxo.
- QR: qualquer biblioteca pequena de geração de QR. A "leitura" do QR é simulada escrevendo ou escolhendo o código.
- Sem backend. Todas as regras de negócio ficam em funções puras em `src/domain/`, para poderem ter testes unitários (ver §11).

### 2.3 Menu de demonstração (ferramentas só do mockup)
Um botão flutuante "Demo", visível em todas as áreas, com:
- **Trocar de perfil / utilizador** (qualquer utilizador dos dados de exemplo).
- **Controlo do relógio:** mostra o "agora" simulado e tem os botões "+15 min", "+1 h", "+1 dia" e "Ir para a data da jornada". Todos os prazos (retenção de vagas, início das jornadas) usam este relógio.
- **Interruptor de rede:** "Online / Sem rede". Simula o modo sem rede do fluxo de terreno (§5.5).
- **Simular eventos de pagamento:** confirmar um MB WAY pendente; marcar uma transferência como recebida.
- **Repor dados de demonstração.**

### 2.4 Fora do âmbito (NÃO construir)
- Autenticação real, registo, recuperação de palavra-passe ou envio de email/SMS.
- Integração real com um prestador de pagamentos, faturas ou cálculo de impostos.
- Apps móveis nativas, notificações push, backend ou base de dados reais.
- Funcionalidades da fase 2 (§10): lista de espera, avaliações, alojamento, integrações estatísticas institucionais. (As reservas para várias pessoas e os extras passaram para o mockup: ver §5.7.)
- Identidade visual. O nome da app e a identidade visual ainda estão por decidir; usa-se o nome provisório **"Jornada"** e uma paleta neutra em tons de terra (verdes e castanhos) [PRESSUPOSTO].

### 2.5 O que o produto real tem de refazer
- Autenticação: o login fictício não tem segurança nenhuma.
- O modelo de dados é um store simples no navegador, sem histórico real de alterações nem tratamento de concorrência.
- Pagamentos, reembolsos e liquidação são simulados.
- O modo sem rede segue a rede do browser e o interruptor do menu de demonstração, mas não usa service workers: sem rede a app não abre se ainda não estiver aberta.
- Acessibilidade: o objetivo é WCAG 2.2 AA (etiquetas, foco visível, contraste), mas nada foi auditado.
- Os dados de exemplo são fictícios. Não usar nomes reais de entidades, pessoas, NIF, IBAN ou números de telefone.

---

## 3. Perfis e permissões

Cada utilizador tem uma conta individual e as permissões dependem do perfil. Os documentos de participação têm prazo de validade e acesso restrito.

| Capacidade | Caçador | Entidade (só as suas zonas) | Administrador |
|---|---|---|---|
| Pesquisar e ver jornadas publicadas | Sim | Sim (as suas) | Sim |
| Candidatar-se / reservar / pagar / cancelar a sua reserva | Sim | Não | Não |
| Carregar e ver os seus documentos | Sim | Não | Não |
| Ver documentos dos inscritos | Não | Sim, só para reservas nas suas jornadas | Sim |
| Ver o ponto de encontro e o perímetro **exatos** da zona | Só com uma reserva **confirmada** nessa zona | Sim | Sim |
| Criar ou editar zonas e jornadas | Não | Sim (exige entidade validada e zona validada) | Sim (ver; pode suspender) |
| Realizar sorteios, aceitar/recusar candidaturas | Não | Sim | Não |
| Registar presenças, validar declarações de abates | Não | Sim | Não |
| Cancelar uma jornada | Não | Sim | Sim |
| Declarar abates da sua reserva | Sim | Não | Não |
| Validar entidades e zonas | Não | Não | Sim |
| Comissões, reembolsos, reclamações | Não | Vê os seus valores | Gere |
| Histórico de alterações | Não | Os seus registos | Todos |

**Regra da localização exata:** antes de ter uma reserva confirmada, o caçador vê apenas o concelho/região e um círculo com a área aproximada. Depois da confirmação, vê o polígono do perímetro e o ponto de encontro.

---

## 4. Modelo de dados

Os nomes dos campos são sugestões e ficam em inglês no código. As etiquetas mostradas no ecrã são em pt-PT.

### 4.1 Objetos
- **User** `{id, role: 'hunter'|'entity'|'admin', name, email, phone, entityId?}`
- **HunterProfile** `{userId, nif, licenceNumber, licenceValidUntil, insuranceValidUntil, municipalityOfResidence, associationMemberOf: entityId[]}`
- **Document** `{id, ownerUserId, type: 'carta_caçador'|'licença'|'seguro'|'outro', fileName, validUntil, uploadedAt}`: um carregamento simulado que guarda só o nome do ficheiro.
- **ManagingEntity** `{id, name, type: 'municipal'|'turística', nif, contact, verificationStatus: 'pendente'|'verificada'|'rejeitada', iban (fictício)}`
- **Zone** `{id, entityId, name, processCode (código de processo no ICNF, ex.: "1234-ICNF"), type: 'municipal'|'turística', region, municipality, perimeter (GeoJSON), meetingPoint {lat,lng,description}, species[], calendar[{species, from: "MM-DD", to: "MM-DD", days: 0–6[], holidays}], modalities[], photos[], rules, access, includedServices[], validationStatus: 'pendente'|'validada'|'rejeitada'}`
- **Jornada** `{id, zoneId, season ("2026/2027"), species[], modality, date, startTime, endTime, slots, admissionCriteria: Criterion[], admissionMode: 'imediata'|'sorteio', applicationDeadline?, lotteryAt?, basePrice, cancellationPolicyText, limits (ex.: "máx. 2 javalis por caçador"), status}`
- **Application** (só em jornadas com sorteio) `{id, jornadaId, hunterId, priorityGroup, status: 'submetida'|'selecionada'|'não selecionada'|'expirada', drawPosition?}`
- **Booking** (reserva) `{id, code (ex.: "JR-7K3Q9"), jornadaId, hunterId, basePrice, hunterFee, totalPaid, status, paymentMethod, holdExpiresAt, createdAt, cancelledAt?, cancelledBy?, resaleOfBookingId?}`
- **Payment** `{id, bookingId, method: 'mbway'|'transferência', amount, reference, status: 'pendente'|'confirmado'|'expirado', confirmedAt?}`
- **Attendance** (presença) `{bookingId, status: 'presente'|'ausente', checkedInAt, method: 'código'|'qr'}`
- **HarvestDeclaration** (declaração de abates) `{id, bookingId, entries: [{species, quantity}], zeroHarvest: boolean, location {lat,lng, source:'gps'|'mapa'}, declaredAt, syncStatus: 'local'|'sincronizado', validationStatus: 'declarado'|'validado'|'corrigido', validatedBy?, correction? {before, after, reason}}`
- **LedgerEntry** (movimento) `{id, bookingId, type: 'pagamento'|'comissão_caçador'|'comissão_entidade'|'reembolso'|'penalização_entidade'|'retenção_plataforma'|'valor_entidade', amount, party: 'caçador'|'entidade'|'plataforma', at}`
- **Complaint** (reclamação) `{id, bookingId?, fromUserId, subject, text, status: 'aberta'|'em análise'|'resolvida', resolutionNote?}`
- **AuditLog** (histórico) `{id, at, actorUserId, action, targetType, targetId, before?, after?}`: só se acrescenta, nunca se apaga. Cria-se uma entrada para cada reserva, pagamento, cancelamento, reembolso e correção de abates.

### 4.2 Estados

**Jornada:** `rascunho → publicada → (inscrições fechadas | sorteio realizado) → completa (todas as vagas ocupadas) ↔ publicada → em curso (no próprio dia) → concluída`. Pode passar a `cancelada` a partir de qualquer estado anterior a `concluída`.

**Reserva:**
```
pendente_pagamento ──(pagamento confirmado antes do fim da retenção)──▶ confirmada
pendente_pagamento ──(retenção expira)──▶ expirada            [vaga libertada]
confirmada ──(caçador cancela)──▶ cancelada_pelo_caçador      [vaga vai para revenda]
confirmada ──(entidade cancela a jornada)──▶ cancelada_pela_entidade
confirmada ──(registo de presença)──▶ presente ──(declaração)──▶ declarada ──(entidade valida)──▶ validada
confirmada ──(jornada termina sem registo de presença)──▶ ausente
```

**Declaração de abates:** `declarado` (pelo caçador) → `validado` (pela entidade) ou `corrigido` (a entidade altera os valores com um motivo obrigatório; os valores antes e depois ficam no histórico).

---

## 5. Regras de negócio

### 5.1 Preços e comissões (fonte p.10)
As duas comissões são calculadas sobre o **preço base** (P) de cada reserva:
- Comissão do caçador = **5% × P**. O caçador paga **1,05 × P**.
- Comissão da entidade = **5% × P**. A entidade recebe **0,95 × P**.
- Receita bruta da plataforma = **10% × P**.

Exemplo com P = 100 €: o caçador paga **105,00 €**, a entidade recebe **95,00 €** e a plataforma fica com **10,00 €** (valor bruto, antes de impostos e custos de pagamento).

Arredondar ao cêntimo (metade para cima). Mostrar todos os valores no formato pt-PT: `105,00 €`.

### 5.2 Pagamentos (fonte p.6)
- **MB WAY:** o caçador indica um número de telemóvel e é "enviado" um pedido de pagamento para esse número. A confirmação chega automaticamente do prestador de pagamentos; no mockup, confirma-se sozinha ao fim de 5 segundos ou pelo menu de demonstração.
- **Transferência bancária:** mostra-se o IBAN (fictício) e uma **referência única** que associa a transferência à reserva. Fica `pendente` até o administrador (ou o menu de demonstração) marcar "Recebimento confirmado".
- **Retenção da vaga:** enquanto o pagamento está pendente, a vaga fica bloqueada. Se o pagamento não chegar dentro do prazo, a reserva passa a `expirada` e a vaga volta a ficar livre. **[PRESSUPOSTO]** Prazos: MB WAY **15 min**, transferência **48 h**, mas nunca depois de 24 h antes do início da jornada; se faltar menos tempo, a transferência não é oferecida. Estes valores ficam em constantes de configuração.
- Quando o pagamento é confirmado, o caçador recebe um **código de reserva** e um **código QR** com esse código.

### 5.3 Admissão (fonte p.5)
Cada jornada tem critérios de admissão que o caçador tem de cumprir antes de reservar. **[PRESSUPOSTO]** Tipos de critério configuráveis:
- `licença_válida`: licença de caça válida na data da jornada.
- `seguro_válido`: seguro válido na data da jornada.
- `residente_município`: residente num determinado concelho (grupo de prioridade, usado nas zonas municipais).
- `sócio_entidade`: sócio da entidade gestora (grupo de prioridade).

Se falhar um critério obrigatório (licença ou seguro), a reserva fica bloqueada e o ecrã diz qual o documento em falta ou expirado, com uma ligação para o carregar.

**Modos de admissão:**
- `imediata`: por ordem de chegada. O caçador reserva diretamente enquanto houver vagas.
- `sorteio`: os caçadores candidatam-se até ao `applicationDeadline`. Na data `lotteryAt`, a entidade carrega em "Realizar sorteio". O sorteio é aleatório, mas ordenado por grupo de prioridade: primeiro residentes e sócios, depois os restantes [PRESSUPOSTO]. Os selecionados recebem uma reserva em `pendente_pagamento` com a retenção normal. Os não selecionados ficam numa lista de suplentes numerada e recebem, por ordem, as vagas que forem ficando livres. O sorteio usa uma **semente guardada, para poder ser reproduzido** e auditado.

### 5.4 Cancelamentos e reembolsos (fonte p.11)
Generalização da tabela da fonte, em que P é o preço base:

| Situação | Caçador | Entidade | Plataforma |
|---|---|---|---|
| **A entidade cancela a jornada** | Reembolso total de **1,05 P** | Não recebe nada e **paga uma penalização de 0,025 P** à plataforma | Recebe 0,025 P (penalização) |
| **O caçador cancela e a vaga NÃO é revendida** | **Sem reembolso** | Recebe **0,95 P** | Fica com **0,10 P** |
| **O caçador cancela e a vaga é revendida** | Reembolso de **1,025 P** | A comissão da entidade na reserva original é anulada, por isso a entidade não recebe nada da reserva original. A nova reserva paga à entidade 0,95 P, como normalmente. | Fica com **0,025 P** da reserva original, mais 0,10 P da nova |

Com P = 100 €, o mockup tem de mostrar exatamente: 105,00 € / 2,50 € · 0 € / 95,00 € / 10,00 € · 102,50 € / 2,50 €.

**Regras da revenda:**
- Quando um caçador cancela, a vaga vai para a **revenda** e volta a poder ser reservada, com a etiqueta "Vaga de revenda".
- Se vários caçadores cancelarem na mesma jornada, as vagas revendidas são atribuídas aos cancelamentos originais **pela ordem dos cancelamentos**: quem cancelou primeiro é reembolsado primeiro.
- **[PRESSUPOSTO]** O caçador pode cancelar até à hora de início da jornada. O resultado fica decidido quando a vaga é revendida (reembolso de 1,025 P de imediato) ou, se não for revendida, no início da jornada (sem reembolso).
- Antes de cancelar, o caçador vê uma confirmação que explica os dois resultados possíveis com os valores em euros.

### 5.5 Jornada no terreno e declaração de abates (fonte p.7, p.9)
- **Presença:** a entidade confirma que o caçador está presente escrevendo o código de reserva ou "lendo" o QR. Só é permitido no dia da jornada.
- **Localização:** a app do caçador identifica a zona e regista o local do abate por **GPS** (simulado: "Usar localização atual" escolhe um ponto dentro do perímetro) ou **tocando no mapa**.
- **Resultado:** espécies e quantidades abatidas. Mostram-se só as espécies permitidas nessa jornada; se uma quantidade passar o limite da jornada, aparece um aviso, mas não se bloqueia.
- **Zero abates é uma declaração explícita** ("Declarar zero abates"). Tem de ser guardada e mostrada de forma diferente de "ainda sem declaração".
- **Sem rede:** com o interruptor em "Sem rede", guardar uma declaração grava-a no telemóvel com `syncStatus: 'local'` e mostra "Guardado no telemóvel — será enviado quando houver rede". Quando o interruptor volta a Online, as declarações pendentes sincronizam-se sozinhas e o estado passa a "Sincronizado".
- **Os dados declarados e os validados ficam separados.** As correções da entidade guardam os valores originais e um motivo obrigatório.
- **[PRESSUPOSTO]** Prazo de declaração: 48 h depois do fim da jornada. Depois disso, uma reserva com presença registada e sem declaração conta como "Sem resposta".

### 5.5a Calendário de caça [períodos e limites: calendário venatório FENCAÇA para terrenos ordenados, épocas 2024/2025 a 2026/2027; dias da semana: PRESSUPOSTO]
- Cada zona define, para cada espécie, o **período do ano** (início e fim; pode atravessar o ano novo) e os **dias de caça** (dias da semana e, à parte, feriados nacionais obrigatórios).
- Ao acrescentar uma espécie, a zona recebe automaticamente o período e o limite diário do calendário venatório (o início pode ser o terceiro domingo de agosto; o fim pode ser o último dia de fevereiro). Os dias propostos são caça menor às quintas, domingos e feriados e caça maior todos os dias. A entidade pode alterar tudo.
- Batidas e montarias de caça maior só de 1 out ao fim de fevereiro. Corrico e cetraria ao coelho-bravo e à lebre até ao fim de fevereiro.
- **Uma jornada só pode ser publicada** (ou, se já publicada, alterada) numa data que esteja dentro do período e num dia de caça de **todas** as suas espécies. O rascunho pode ser guardado. A mensagem diz que espécie falha e porquê.
- O caçador vê o período, os dias e o limite diário de cada espécie na página da zona, com o desenho de cada animal, e pode procurar qualquer espécie cinegética nos filtros.

### 5.6 Regras de confiança (fonte p.12)
- A entidade tem de ser **validada** pelo administrador, e cada zona **validada**, antes de se poder publicar qualquer jornada. Até lá, aparece uma faixa "Pendente de validação" e a publicação fica desativada.
- Documentos e localizações exatas só são visíveis para os perfis indicados na §3.
- Todas as alterações a reservas, pagamentos e resultados ficam registadas no histórico.
- Fora das vistas de operação da própria entidade, as estatísticas mostram-se só de forma agregada, nunca por caçador identificado.

### 5.7 Documentos, rede, preços, amigos e sugestões
- **Documentos:** ao carregar, a app lê o número, o titular e a validade e verifica se é o tipo pedido, se é do titular da conta e se está válido. O caçador não escreve datas. Documento rejeitado mostra o motivo.
- **Licença e seguro válidos na data da jornada são sempre obrigatórios** para reservar, candidatar-se, pagar uma vaga de sorteio ou ser incluído na reserva de um amigo.
- **Sem rede:** só a declaração de abates funciona (e fica na fila). Tudo o que precisa do servidor fica bloqueado, com o aviso ao lado do botão.
- **Preços:** a entidade define o preço por caçador e, se quiser, preços para residentes no concelho e para sócios (cada caçador paga o mais baixo a que tem direito), e extras opcionais por pessoa (almoço no local, cão, guia…). Sem alojamento.
- **Amigos:** o caçador sincroniza os contactos do telemóvel; os números que correspondem a caçadores registados passam a amigos. Pode reservar para si e para amigos de uma vez (uma senha por pessoa, um pagamento). Se um deles não puder ir, não se reserva ninguém.
- **Reclamações e sugestões sobre a aplicação**, do caçador e da entidade, respondidas pela administração.
- **Pesquisa:** cada filtro (espécies, regiões, modalidades) aceita vários valores.
- **ICNF:** os mapas mostram as zonas de caça oficiais; a entidade importa nome, tipo e perímetro pelo número de processo; a administração compara a zona com o registo antes de a validar.

---

## 6. App do caçador (layout de telemóvel)

Navegação inferior: **Pesquisar · Reservas · Jornada (terreno) · Perfil**.

| ID | Ecrã | Tem de conter | Ação principal |
|---|---|---|---|
| H-01 | Pesquisa / Descoberta | Filtros: espécie, região, data (intervalo), modalidade, preço total (intervalo). Resultados em cartões: nome da zona, região, data, espécies, modalidade, **preço total (1,05 P)**, vagas disponíveis, modo de admissão ("Sorteio" / "Reserva imediata"). Alternar entre lista e mapa. Estado vazio: "Sem jornadas para estes filtros" e um botão "Limpar filtros". | Abrir uma jornada |
| H-02 | Página da zona | Entidade e tipo, área aproximada no mapa (exata só depois da confirmação), espécies, modalidades, fotografias (imagens de substituição), regras, acessos, serviços incluídos, próximas jornadas da zona | Escolher uma jornada |
| H-03 | Detalhe da jornada | Época, espécies, data e horário, vagas livres/total, critérios de admissão com "cumpre" ou "não cumpre" para o caçador atual, **discriminação do preço** (preço base, plataforma 5%, total), condições de cancelamento, limites, estado | "Reservar" ou "Candidatar-me ao sorteio" |
| H-04 | Admissão | Lista dos critérios face aos documentos do caçador. Documentos em falta ou expirados têm ligação para o H-10. Nos sorteios: grupo de prioridade, prazo de candidatura e data do sorteio | Submeter candidatura ou avançar para o pagamento |
| H-05 | Pagamento | Resumo e escolha do método. **MB WAY:** campo do telemóvel, depois o estado "Pedido enviado — aprove na app MB WAY" com contagem decrescente. **Transferência:** IBAN, valor, referência única, prazo e contagem decrescente. | Pagar |
| H-06 | Reserva confirmada | Código de reserva, QR, resumo da jornada, **ponto de encontro e perímetro exatos agora visíveis**, "Adicionar ao calendário" (simulado) | — |
| H-07 | As minhas reservas | Separadores: Próximas · Pendentes · Candidaturas · Histórico. Cada linha mostra o seu estado | Abrir uma reserva |
| H-08 | Detalhe da reserva | Cronologia do estado (criada, paga, presença, declarada, validada), dados do pagamento, QR, "Cancelar reserva" (com a explicação da §5.4), "Abrir reclamação" | Cancelar / reclamar |
| H-09 | Jornada no terreno | Disponível no dia da jornada para uma reserva confirmada: mostra o QR para o registo de presença, o mapa com a posição do caçador e "Registar resultado", que abre o formulário de abates (contador por espécie permitida, local por GPS ou mapa, opção "Zero abates"). Mostra o indicador sem rede e a fila de sincronização. | Declarar |
| H-10 | Perfil e documentos | Dados pessoais, licença e seguro com datas de validade (a vermelho quando expirados), carregamentos (simulados), concelho, associações | Carregar documento |

**Critérios de aceitação: caçador**
- **AC-H1** Dado que há jornadas nos dados de exemplo, quando filtro pela espécie "Perdiz-vermelha" e pela região "Alentejo", então só aparecem as jornadas publicadas correspondentes com vagas livres ou candidaturas abertas, com o preço total já com a comissão de 5%.
- **AC-H2** Dado que o meu seguro expirou antes da data da jornada, quando abro a admissão, então a reserva fica bloqueada e a linha do seguro diz "Seguro expirado em DD/MM/AAAA", com uma ligação para carregar um novo.
- **AC-H3** Dado que escolho MB WAY, quando o pagamento é confirmado dentro de 15 minutos, então a reserva passa a "Confirmada" e vejo um código de reserva e um QR.
- **AC-H4** Dado que escolho transferência, quando o relógio passa o prazo sem o pagamento ser marcado como recebido, então a reserva passa a "Expirada" e o número de vagas livres sobe 1.
- **AC-H5** Dada uma reserva confirmada com preço base de 100 €, quando cancelo, então a confirmação mostra "Se a vaga for revendida: reembolso de 102,50 €. Se não for revendida: sem reembolso."
- **AC-H6** Dado que estou sem rede no dia da jornada, quando guardo uma declaração de 0 abates, então fica gravada como "Zero abates — guardado no telemóvel" e sincroniza quando volto a ter rede.
- **AC-H7** Antes de a minha reserva estar confirmada, o ponto de encontro e o perímetro exatos nunca são mostrados.

---

## 7. Portal da entidade (layout de computador)

Navegação lateral: **Painel · Zonas · Jornadas · Inscritos · Terreno · Revenda · Financeiro · Relatórios · Histórico**. No topo, um seletor de zona permite a uma entidade com várias zonas trocar entre elas.

| ID | Ecrã | Tem de conter |
|---|---|---|
| E-01 | Painel | Jornadas de hoje e dos próximos 7 dias, vagas ocupadas/total, pagamentos pendentes, declarações por validar, alertas (retenções a expirar, zona não validada) |
| E-02 | Zonas | Lista de zonas com o estado de validação. Editor da zona: identificação, código de processo, tipo, mapa com o perímetro (desenhar ou carregar GeoJSON; no mockup basta editar o polígono de exemplo), ponto de encontro, espécies (barra de pesquisa sobre o catálogo de espécies cinegéticas) com o calendário de cada uma (período do ano e dias de caça), modalidades, fotografias, regras, acessos, serviços |
| E-03 | Jornadas | **Vista de calendário** (mês) e vista de lista. Formulário "Nova jornada": época, espécies, modalidade, data e horário, vagas, preço base (com o cálculo em tempo real: o caçador paga X, a entidade recebe Y), modo e critérios de admissão, prazo de candidatura / data do sorteio, texto de cancelamento, limites. Ações: publicar, editar, cancelar (com uma confirmação que mostra a penalização: "Será cobrada uma penalização de 2,50 € por reserva"). |
| E-04 | Inscritos | Por jornada: inscritos e candidatos, estado da reserva, estado do pagamento, documentos (consultar, com validade), grupo de prioridade. Nos sorteios: botão "Realizar sorteio", resultados com a posição no sorteio e, depois, a lista de suplentes. |
| E-05 | Terreno (presenças e abates) | Registo de presença escrevendo o código ou pela simulação "Ler QR". Lista de presenças (presente / ausente / ainda não). Tabela de declarações: caçador, espécies e quantidades, zero abates, local, hora da sincronização. Ações "Validar" e "Corrigir" (motivo obrigatório). As declarações em falta aparecem claramente como "Sem resposta", diferente de "Zero abates". |
| E-06 | Cancelamentos e revenda | Reservas canceladas pela ordem dos cancelamentos, quais foram revendidas e a quem, valores dos reembolsos, vagas em revenda ainda livres |
| E-07 | Financeiro | Pagamentos recebidos e pendentes; comissões; valores a receber (líquido por jornada); reembolsos; **extrato por reserva** (todos os movimentos de uma reserva); "Exportar CSV" (descarga real de um ficheiro CSV gerado no navegador) |
| E-08 | Relatórios | Relatórios básicos (indicadores da fonte p.9, só das próprias zonas): abates por espécie e época, ocupação em %, valor transacionado, presenças, cobertura das declarações (declaradas / validadas / zero / sem resposta) |
| E-09 | Histórico | Histórico de alterações filtrado pelos registos da própria entidade |

**Critérios de aceitação: entidade**
- **AC-E1** Dado que a minha entidade está "pendente", quando abro Jornadas, então "Publicar" está desativado e uma faixa explica que o administrador tem primeiro de validar a entidade.
- **AC-E2** Dada uma jornada com sorteio com 12 candidatos para 8 vagas (4 residentes), quando realizo o sorteio, então os 4 residentes são selecionados primeiro, outros 4 são selecionados ao acaso, os 4 restantes ficam como suplentes 1–4 e a semente do sorteio fica registada.
- **AC-E3** Dado um caçador com reserva confirmada, quando escrevo o código de reserva no dia da jornada, então fica "Presente". Noutro dia, a ação é recusada com uma explicação.
- **AC-E4** Dada uma declaração de 3 perdizes, quando a corrijo para 2 com o motivo "Contagem no ponto de encontro", então os dois valores e o motivo aparecem no histórico e o estado passa a "Corrigido".
- **AC-E5** Dado que cancelo uma jornada com 6 reservas confirmadas de 100 €, então cada caçador é reembolsado em 105,00 €, o meu financeiro mostra 6 × 2,50 € = 15,00 € de penalizações e as reservas aparecem como "Cancelada pela entidade".
- **AC-E6** "Exportar CSV" descarrega um ficheiro com uma linha por reserva: código, caçador, jornada, preço base, comissão do caçador, comissão da entidade, valor líquido da entidade, estado, reembolso.

---

## 8. Backoffice de administração (layout de computador)

| ID | Ecrã | Tem de conter |
|---|---|---|
| A-01 | Visão geral | Totais da plataforma: entidades ativas, jornadas publicadas, reservas por estado, valor transacionado, receita bruta da plataforma (comissões + penalizações + retenções) |
| A-02 | Entidades e zonas | Fila de validação de entidades: dados e documentos da entidade, aprovar/rejeitar com motivo. Fila de validação de zonas: verificação do perímetro no mapa, aprovar/rejeitar. Suspender uma entidade. |
| A-03 | Pagamentos | Transferências pendentes com a respetiva referência: "Confirmar recebimento". Retenções expiradas. |
| A-04 | Comissões e reembolsos | Movimentos de todas as entidades com filtros, reembolsos por processar ("Marcar como reembolsado"), penalizações |
| A-05 | Reclamações | Lista de reclamações, detalhe com a reserva associada, mudança de estado, nota de resolução |
| A-06 | Estatísticas | Indicadores agregados da §9 de todas as entidades, com a nota "Os dados descrevem as entidades aderentes, não todo o país." |
| A-07 | Auditoria | Histórico completo de alterações com filtros (autor, ação, objeto, data) |

**Critérios de aceitação: administração**
- **AC-A1** Dada uma entidade pendente, quando a aprovo, então o utilizador dessa entidade pode publicar jornadas nas zonas validadas e a aprovação fica no histórico.
- **AC-A2** Dada uma transferência pendente com a referência "JR-7K3Q9-T", quando confirmo o recebimento antes de a retenção expirar, então a reserva passa a "Confirmada".

---

## 9. Estatísticas (fonte p.9)

| Dados recolhidos | Indicador |
|---|---|
| Espécie, data e resultados | Abates por espécie e época |
| Presenças e duração | Esforço de caça e resultados por participante |
| Zona e localização | Distribuição territorial (mapa de calor ou pontos por região) |
| Vagas, reservas e preço | Ocupação e valor transacionado |
| Estado das declarações | Cobertura e qualidade da informação |

Regras: mostrar separadamente os valores declarados e os validados; contar **zero abates** separadamente de **sem resposta**; indicar em cada gráfico o seu âmbito (zonas próprias ou todas as entidades aderentes).

---

## 10. Fase 1 e evolução posterior (fonte p.13)

**No mockup (fase 1):** perfis e gestão das zonas · calendário, vagas e preços · admissão, reservas e pagamentos · cancelamentos e reembolsos · presenças e registo de abates · mapa e registo sem rede · relatórios básicos.

**Evolução posterior (não construir):** lista de espera e avaliações · alojamento · integrações estatísticas institucionais.

---

## 11. Dados de exemplo e cenários de demonstração

### 11.1 Dados sintéticos (mínimo)
- **Utilizadores:** 1 administrador; 3 utilizadores de entidades (2 entidades validadas, 1 pendente); 6 caçadores, incluindo um com o seguro expirado, dois residentes no concelho da zona municipal e um sócio da entidade turística.
- **Entidades:** "Câmara Municipal de Vale Fictício" (municipal, validada) · "Herdade do Monte Inventado, Lda." (turística, validada) · "Associação Caça Serra Exemplo" (municipal, **pendente**).
- **Zonas (5):** distribuídas pelo Alentejo, Beira Interior, Trás-os-Montes e Ribatejo, com polígonos simples perto de coordenadas reais. Uma zona ainda por validar.
- **Espécies:** catálogo de espécies cinegéticas em `src/domain/species.ts`. Nas jornadas de exemplo: perdiz-vermelha, coelho-bravo, lebre, javali, veado, tordo-comum, tordo-zornal, pombo-torcaz, galinhola. Todas as jornadas de exemplo cumprem o calendário da sua zona.
- **Modalidades:** caça de salto, batida, montaria, espera, aproximação.
- **Jornadas (≥ 15):** época 2026/2027, distribuídas pelas 8 semanas seguintes ao "agora" simulado. Incluir: preços base entre 40 € e 450 €; pelo menos 2 sorteios (um com mais candidatos do que vagas); 1 completamente esgotada; 1 **hoje** (para a demonstração no terreno); 2 no passado com declarações variadas (validadas, corrigidas, zero abates, sem resposta), para os relatórios terem dados.
- **Reservas:** em todos os estados da §4.2, incluindo uma transferência pendente e uma reserva cancelada pelo caçador que já foi revendida.

### 11.2 Cenários de demonstração de ponta a ponta (o mockup está pronto quando todos funcionam)
1. **Reservar e pagar:** a caçadora Ana pesquisa perdiz no Alentejo, abre uma jornada de 100 €, passa a admissão, paga por MB WAY e recebe o código e o QR. O ponto de encontro exato aparece.
2. **Transferência expirada:** o caçador Bruno escolhe transferência e não paga. O relógio da demonstração avança 48 h, a reserva expira e a vaga fica livre.
3. **Sorteio:** a entidade realiza o sorteio de uma jornada com mais candidatos do que vagas. Os residentes são selecionados primeiro, é criada a lista de suplentes e os selecionados têm de pagar dentro da retenção.
4. **Cancelar com revenda:** a Ana cancela. O Bruno reserva a vaga de revenda. A Ana vê um reembolso de 102,50 €. O extrato da entidade mostra a comissão original anulada e 95,00 € da reserva do Bruno. Plataforma: 2,50 € + 10,00 €.
5. **Cancelar sem revenda:** outro caçador cancela e ninguém volta a reservar. No início da jornada: sem reembolso, entidade 95,00 €, plataforma 10,00 €.
6. **A entidade cancela:** a entidade cancela uma jornada com reservas confirmadas. Cada caçador recebe 105,00 € de volta e é cobrada à entidade uma penalização de 2,50 € por reserva.
7. **Terreno sem rede:** na jornada de hoje, a entidade regista a presença da Ana pelo QR. A Ana passa a "Sem rede", declara 2 perdizes por GPS e volta a ficar online. A declaração sincroniza e a entidade valida-a.
8. **Zero abates vs sem resposta:** numa jornada passada, o relatório mostra os caçadores com "Zero abates" separados dos "Sem resposta".
9. **Adesão:** o administrador aprova a entidade pendente e valida a sua zona. Essa entidade publica a primeira jornada, que aparece na pesquisa dos caçadores.

### 11.3 Testes obrigatórios
Testes unitários (Vitest) para `src/domain/`: cálculo de preços e comissões, os três casos de cancelamento (incluindo revenda com vários cancelamentos, pela ordem), expiração da retenção, ordenação do sorteio por prioridade com uma semente fixa, e regras de estado das declarações de abates. Cada teste tem de reproduzir exatamente os valores da §5.1 e da §5.4.

---

## 12. Pressupostos e decisões em aberto

### Pressupostos assumidos neste documento (confirmar ou alterar)
| # | Pressuposto | Onde |
|---|---|---|
| A1 | O mockup é uma única aplicação web com seletor de perfil; a área do caçador usa layout de telemóvel | §2.1 |
| A2 | Tecnologia: Vite + React + TS + Tailwind + Leaflet, estado em localStorage | §2.2 |
| A3 | Nome provisório "Jornada", paleta neutra em tons de terra | §2.4 |
| A4 | Prazos de retenção: MB WAY 15 min, transferência 48 h (e nunca depois de 24 h antes da jornada) | §5.2 |
| A5 | Tipos de critério de admissão e grupos de prioridade no sorteio (primeiro residentes e sócios) | §5.3 |
| A6 | O caçador pode cancelar até ao início da jornada; o resultado decide-se na revenda ou no início | §5.4 |
| A7 | Prazo de declaração de abates: 48 h depois da jornada | §5.5 |
| A8 | Ecrãs e documentação em pt-PT; nomes no código em inglês | — |

### Decisões em aberto da fonte (p.15). Não bloqueiam o mockup.
- Nome da app e identidade visual.
- Prestador de pagamentos e prazo de entrega às entidades.
- Condições contratuais e tratamento fiscal, incluindo a aplicação das comissões às zonas municipais (fonte p.10: "por validar").
- Entidades do piloto, orçamento e calendário.

---

## 13. Definição de pronto
- [ ] Todos os ecrãs H-01…H-10, E-01…E-09 e A-01…A-07 existem e são acessíveis pela navegação.
- [ ] Todos os critérios de aceitação AC-H1…H7, AC-E1…E6 e AC-A1…A2 se verificam quando testados à mão.
- [ ] Os 9 cenários de demonstração da §11.2 funcionam de ponta a ponta, a partir de "Repor dados de demonstração".
- [ ] Os testes unitários do domínio (§11.3) passam.
- [ ] Todos os valores mostrados batem certo com a §5 ao cêntimo, no formato pt-PT.
- [ ] Sem dados pessoais, IBAN ou NIF reais; a faixa "PROTÓTIPO" está em todos os ecrãs.
- [ ] O README explica como correr a app (`npm install && npm run dev`), os utilizadores de demonstração e o menu de demonstração.
