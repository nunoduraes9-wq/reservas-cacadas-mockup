# Decisões tomadas durante a construção do mockup

A referência principal é o `REQUIREMENTS.md`, e os seus pressupostos A1–A8 (§12) foram aplicados tal como estão escritos. Os pontos abaixo são lacunas ou ambiguidades resolvidas durante a construção, sempre com a opção mais simples que funciona.

## Valores e preços
1. **Os valores são guardados em cêntimos inteiros.** As percentagens são aplicadas em pontos base, com arredondamento ao cêntimo (metade para cima), em `src/domain/money.ts`. Por exemplo, 2,5 % de 45,00 € = 1,125 € → **1,13 €**.
2. **Formato pt-PT:** `105,00 €`. Os milhares só são separados por espaço a partir de cinco algarismos (`1234,56 €`, `12 345,67 €`), segundo a convenção tipográfica portuguesa.
3. **Os movimentos têm sinal.** Um cancelamento nunca apaga nada. Acrescenta movimentos de anulação (`valor_entidade`, `comissão_entidade` e `comissão_caçador` negativos) e um movimento de `reembolso`, `retenção_plataforma` ou `penalização_entidade`. Os totais são a soma dos movimentos. Receita bruta da plataforma = comissões dos caçadores + comissões das entidades + penalizações + retenções.

## Cancelamentos e revenda
4. **Que reserva conta como revenda.** Qualquer reserva da mesma jornada criada *depois* do cancelamento de um caçador, e depois confirmada, ocupa a vaga de revenda pendente mais antiga (pela ordem dos cancelamentos), mesmo que a jornada ainda tenha vagas que nunca foram vendidas. É a regra mais simples que faz funcionar o cenário 4, e favorece o caçador que cancelou.
5. **Os cancelamentos não revendidos são resolvidos no início da jornada** (A6). Também são tratados como "não revendida" se a entidade cancelar a jornada primeiro, porque o caçador já tinha desistido da vaga.
6. **Desistir antes de pagar** (botão "Desistir" no ecrã de pagamento) passa a reserva a `expirada` e liberta a vaga. Não foi criado nenhum estado novo.

## Pagamentos e retenções
7. **A transferência só é oferecida enquanto `início − 24 h > agora`.** O prazo é `min(agora + 48 h, início − 24 h)`. A retenção do MB WAY é de 15 min, limitada ao início da jornada.
8. **O MB WAY confirma-se sozinho ao fim de 5 segundos simulados.** O menu de demonstração permite desligar isto, para deixar expirar uma retenção MB WAY, e confirmar um pagamento à mão.
9. **Retenção para os selecionados no sorteio:** 48 h a contar do sorteio (limitada ao início da jornada). O caçador escolhe o método de pagamento quando paga.

## Sorteio
10. **Residentes e sócios partilham o primeiro nível de prioridade.** Cada nível é baralhado com um gerador pseudoaleatório com semente (mulberry32). Os candidatos são primeiro ordenados por id, para que a mesma semente dê sempre a mesma ordem. A semente fica guardada na jornada e no histórico.
11. **O sorteio pode ser realizado logo que o prazo de candidatura termina.** `lotteryAt` é a data anunciada e não é imposta. O campo da semente tem um valor por omissão derivado do relógio e pode ser editado.
12. **Lista de suplentes:** quando uma reserva de sorteio expira ou é cancelada antes do início da jornada, o suplente seguinte recebe uma reserva `pendente_pagamento` com retenção de 48 h. As jornadas com sorteio nunca passam a reserva direta.
13. **Os critérios de prioridade (residência, sócio) não bloqueiam:** só definem o grupo de prioridade. A licença e o seguro são critérios obrigatórios que bloqueiam.

## Localização, terreno e declarações
14. **A localização exata é decidida por zona.** Um caçador vê o perímetro e o ponto de encontro de uma zona se tiver nessa zona alguma reserva confirmada ou num estado posterior (confirmada, presente, declarada, validada, ausente), incluindo reservas passadas. Nos dados de exemplo, a Ana não tem reservas na ZCM de Vale Fictício, para que no cenário 1 se veja a localização a aparecer.
15. **O registo de presença é permitido a qualquer hora do dia da jornada** (relógio simulado).
16. **Declarar exige o registo de presença** (`presente`). Se a entidade ainda não registou a presença, a app do caçador diz isso. O prazo fecha 48 h depois do fim da jornada (A7).
17. **As correções mantêm os valores declarados em `entries` e põem os valores validados em `correction.after`,** com o motivo obrigatório. Os relatórios mostram lado a lado os totais declarados e os validados.
18. **As reservas confirmadas sem registo de presença passam a `ausente` à hora de fim da jornada.**
19. **"Esforço de caça" (§9)** é mostrado como abates validados por participante presente. A duração da presença não é registada.

## Relógio simulado e dados de exemplo
20. **O relógio corre em tempo real** (1 segundo simulado por segundo) e pode ser posto em pausa. Os saltos processam por ordem cronológica todos os eventos devidos: confirmação automática do MB WAY, expiração de retenções, resolução no início da jornada, ausências no fim. Não há forma de andar com o relógio para trás.
21. **"Ir para a data da jornada"** leva o relógio à hora de início da jornada escolhida. Um botão "Fim" leva-o a um minuto depois do fim.
22. **Os dados de exemplo são gerados correndo o próprio motor da app** numa linha temporal que começa 40 dias antes do "agora", para que todos os movimentos e o histórico fiquem coerentes. Depois de repor os dados, o "agora" é **quinta-feira, 19/11/2026 07:30** (uma quinta-feira, para a jornada de hoje numa zona municipal cair num dia de caça). A transferência pendente tem a referência fixa `JR-7K3Q9-T`, usada no AC-A2.
23. **Os dados de exemplo têm 14 caçadores (o mínimo era 6).** O AC-E2 precisa de 12 candidatos, 4 deles residentes. Os 6 caçadores "com nome" da §11.1 são a Ana, o Bruno, a Carla, o Diogo, o Eduardo e a Filipa.

## Ecrãs e privacidade
24. **As vistas de operação da entidade mostram os nomes dos caçadores** (Inscritos, Terreno, Revenda, Financeiro). São as "vistas de operação da própria entidade" permitidas na §5.6. Relatórios e Estatísticas mostram só valores agregados.
25. **A exportação CSV** usa `;` como separador, vírgula decimal e BOM UTF-8, para o Excel em pt-PT a abrir corretamente.
26. **Tecnologia:** a recomendada, com Zustand para o store, Tailwind CSS v3, Leaflet usado diretamente (sem react-leaflet) e `qrcode.react` para os QR. As animações do mapa estão desligadas, para que uma navegação rápida nunca deixe um mapa meio destruído.

## Design (direção "clássico de campo")
27. **O design foi revisto com a lista de verificação [unslop](https://github.com/heydamir/unslop) de Damir Sokolovsky (CC BY 4.0).** Uma primeira passagem só poliu o aspeto; a segunda mudou a direção para um *clássico de campo*: sóbrio, de qualidade, pensado para o público habitual da caça, sem exageros.
28. **Cores:** papel quente como fundo, verde loden (`mato`) como cor principal e latão (`latao`) só para pequenos detalhes, como a marca, a página ativa e as curvas de nível principais.
29. **Tipografia:** Newsreader (serifa) para títulos, preços e números grandes; IBM Plex Sans para a interface e IBM Plex Mono para códigos e horas. A app do caçador usa letra a 15 px e áreas de toque maiores.
30. **Momento visual:** relevos em curvas de nível (`src/ui/Topo.tsx`) nos cartões, no detalhe da jornada e na entrada. São gerados a partir do identificador da zona e **não** do perímetro, para nunca revelar a localização antes da reserva confirmada (AC-H7).
31. **Pesquisa e listas:** as espécies estão numa fila de botões no topo e os restantes filtros num painel "Filtros". Com o painel fechado, os filtros ativos aparecem como etiquetas em latão que se removem com um toque, para nenhum filtro esconder jornadas sem o caçador perceber. Cartões de jornada e de reserva usam uma miniatura de relevo com a data (`DateTile`), um só elemento em serifa por cartão e uma barra de ocupação.
32. **Portais:** barra lateral em loden com a página ativa marcada a latão. O painel da entidade tem um gráfico de ocupação das próximas três semanas como peça principal; o calendário usa cartões brancos com o dia em serifa e jornadas com marca lateral.
33. **Estados:** pastilhas neutras com um ponto de cor; ícones lucide em vez de emoji; faixa "Protótipo · dados fictícios" discreta em todos os ecrãs.
34. **App do caçador, restantes ecrãs:** reservas com cronologia em linha, terreno com contadores grandes (botões de 44 px) e estado da rede numa faixa, perfil com cartão de identidade e validade dos documentos com ícone.

## Calendário de caça e espécies (revisão com um caçador)
35. **"Código de processo" em vez de "código oficial".** É assim que os caçadores e o ICNF identificam uma zona de caça. O campo passou a `processCode`, no formato `9101-ICNF` (números fictícios).
36. **Cada zona tem um calendário por espécie:** período do ano (início e fim, dd/mm, que pode atravessar o ano novo) e dias de caça (dias da semana e, à parte, feriados nacionais obrigatórios, incluindo Sexta-feira Santa, Páscoa e Corpo de Deus). Ao acrescentar uma espécie, a zona recebe os valores automáticos do item 40; os dias propostos são caça menor às quintas, domingos e feriados e caça maior todos os dias. A entidade confirma-os ou altera-os. Nos dados de exemplo, as zonas turísticas caçam todos os dias.
37. **Uma jornada só é publicada numa data que cumpra o calendário da zona para todas as suas espécies.** O rascunho pode ser guardado; uma jornada já publicada não pode mudar para uma data fora do calendário. O formulário mostra o período e os dias de cada espécie e explica a falha ("quarta-feira não é dia de caça nesta zona"). As datas das jornadas de exemplo nas zonas municipais passaram para quintas, domingos e um feriado (1 de dezembro).
38. **Catálogo de espécies cinegéticas** (`src/domain/species.ts`): as 35 espécies do calendário venatório para terrenos ordenados, de caça menor e maior, com pesquisa sem acentos e por família ("tordo" encontra os quatro tordos, "pato" as aves aquáticas, "caça maior" o grupo). A barra de pesquisa aparece no editor de zona e nos filtros do caçador. A fila de botões da pesquisa mostra só as espécies com jornadas publicadas; qualquer outra encontra-se pela barra.
39. **Os valores do catálogo não substituem o calendário venatório em vigor.** Antes do produto real: confirmar espécies, períodos, processos e dias com o ICNF (por época e por região, incluindo as decisões anuais como a da rola-comum, que não consta do calendário usado).

## Calendário venatório FENCAÇA e desenhos das espécies
40. **Os valores automáticos vêm do "Calendário Venatório para as Épocas 2024/2025, 2025/2026, 2026/2027 — Terrenos Ordenados" (FENCAÇA)**, que um caçador indicou como o correto. Para cada espécie: período (início e fim) e limite diário por caçador. Exemplos: pato-real e galeirão do 3.º domingo de agosto a 20 jan (10 por dia, em conjunto); pombos-bravo e torcaz do 3.º domingo de agosto a 20 fev (50); codorniz 1 set – 30 nov (10); narcejas e tarambola-dourada 1 nov – 20 jan; galinhola 1 nov – 10 fev (3); tordos 1 nov – 20 fev (40); coelho-bravo e lebre 1 set – 31 dez; perdiz-vermelha e faisão 1 out – 31 jan; pombo-da-rocha do 3.º domingo de agosto a 31 dez (25); gralha-preta e pega-rabuda do 3.º domingo de agosto ao fim de fevereiro; raposa e saca-rabos 1 out – fim de fevereiro; caça maior (javali, gamo, veado, corço, muflão) todo o ano, 1 jun – 31 mai. Os "outros patos" (nota e) vão de 1 out a 20 jan, com 1 exemplar (frisada, pato-trombeteiro, zarro-comum, zarro-negrinha) ou 10 (marrequinha, arrábio, piadeira). Quando o calendário remete o limite para o plano de exploração (nota b), a app diz "limite no plano da zona". Saíram do catálogo as espécies que não constam deste calendário (rola-comum, estorninho-malhado, abibe, gaio); entrou a galinha-de-água.
41. **Datas móveis no calendário:** o início "3D" é o terceiro domingo de agosto, calculado para o ano da data (16/08/2026, 15/08/2027). O fim "fim de fevereiro" guarda-se como 29/02 e vale como 28/02 nos anos que não são bissextos. No editor de zona escreve-se "3D" no início do período.
42. **Regras por modalidade (notas c e d):** batidas e montarias de caça maior só de 1 out ao fim de fevereiro, mesmo que a espécie se cace todo o ano; a caça a corrico e por cetraria ao coelho-bravo e à lebre vai até ao fim de fevereiro (em vez de 31 dez). Para isso, "corrico" e "cetraria" passaram a ser modalidades. A verificação da jornada usa a modalidade escolhida.
43. **Os dias da semana continuam a ser um pressuposto.** O calendário FENCAÇA não define dias da semana para terrenos ordenados; mantêm-se as quintas, domingos e feriados como sugestão para a caça menor, que a entidade pode mudar.
44. **Cada espécie tem um desenho (silhueta) da sua família**, para o caçador ver logo o que se caça: no topo da página da zona (os animais da zona sobre o mapa de curvas de nível), no topo da jornada (as espécies dessa jornada), em medalhões de latão na lista "Espécies e calendário de caça", na declaração de abates e no editor de zona, e em pequenos ícones nos cartões de pesquisa, nas reservas e na lista de espécies da pesquisa. Desenhos de game-icons.net (licença CC BY 3.0, Lorc, Delapouite e outros), através do pacote `react-icons`; a perdiz e o faisão foram desenhados para o mockup no mesmo estilo (`src/ui/GameBirds.tsx`), porque não existem nessa coleção. Um desenho por família: os quatro tordos partilham um, os patos outro, os cervídeos outro.
