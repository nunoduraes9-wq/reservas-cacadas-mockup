# Guião de teste com caçadores e gestores de zonas

Objetivo: ver se caçadores e gestores conseguem usar o mockup sozinhos, onde se perdem, e confirmar as regras que ainda são pressupostos. Não estamos a vender a ideia nem a ensinar a app.

## O que queremos aprender

1. O caçador encontra uma jornada, percebe o preço e as condições e reserva sem ajuda?
2. O calendário de caça da zona (período, dias, limite diário) percebe-se, incluindo "3.º dom. de ago"?
3. As regras de cancelamento e revenda percebem-se antes de cancelar?
4. O gestor consegue acrescentar uma espécie à zona e publicar uma jornada, e percebe porque é que uma data é recusada?
5. Os pressupostos de negócio fazem sentido para quem caça e gere zonas (ver "Perguntas a confirmar").

## Quem

- **3 a 5 caçadores**, misturando: residente num concelho com ZCM, alguém que caça fora da sua região, alguém pouco à vontade com telemóveis.
- **1 a 2 gestores**: alguém de uma câmara ou associação que gere uma ZCM e, se possível, alguém de uma zona turística (ZCT).
- Sessões individuais de 30 a 45 minutos. Com 5 pessoas já aparecem os problemas principais.

## Preparação (antes de cada pessoa)

1. No PC, abrir a pasta do projeto e correr:

   ```bash
   npm run dev:phone
   ```

2. Caçadores: no telemóvel deles, na mesma rede Wi-Fi, abrir `http://<IP do PC>:5173` (o IP vê-se com `ipconfig`). Gestores: no PC, em ecrã grande.
3. **Demo > Repor dados de demonstração.** Isto repõe as reservas e os filtros da pesquisa.
4. Entrar como:
   - caçador: **Bruno Teste Silva** (documentos válidos, sem reserva para 26/11);
   - gestor: **Marta Gestora (Vale Fictício)**.
5. Pedir autorização para tomar notas (e gravar o ecrã, se a pessoa aceitar).
6. Ter à mão a folha de registo (fim deste documento).

O botão Demo é só para o moderador. Se a pessoa lhe tocar, diga que é uma ferramenta de teste.

## Como conduzir

Diga, por palavras suas:

> "Isto é um protótipo, com dados inventados e sem pagamentos reais. Estamos a testar a app, não a si: se alguma coisa for difícil, a culpa é da app e é isso que queremos descobrir. Vá dizendo em voz alta o que está a pensar e o que espera que aconteça. Eu não vou ajudar durante as tarefas, mas no fim falamos de tudo."

Durante as tarefas:

- Leia a tarefa tal como está escrita. Não diga onde carregar nem use palavras dos botões.
- Se a pessoa perguntar "carrego aqui?", responda "o que acha que vai acontecer?".
- Só ajude se estiver parada há mais de 2 minutos. Anote que precisou de ajuda e em quê.
- Anote o que a pessoa diz, sobretudo surpresas ("ah, pensava que…") e palavras que ela usa em vez das da app.

## Aquecimento (5 min)

1. Como encontra hoje uma jornada numa zona que não é a sua? Como marca e como paga?
2. O que mais o irrita nesse processo?
3. Em que zonas caça, e que espécies?

## Tarefas do caçador (telemóvel, como Bruno)

| # | Tarefa (ler em voz alta) | Conta como sucesso | Observar |
|---|---|---|---|
| C1 | "Quer caçar perdiz no Alentejo na próxima semana. Encontre uma jornada e reserve um lugar, pagando com MB WAY." | Chega a "Reserva confirmada" com o código e o QR (ZCM de Vale Fictício, 26/11, 105,00 €). | Usa a fila de espécies ou os filtros? Percebe que 105,00 € já inclui a taxa? Lê os critérios de admissão? Estranha só ver o ponto de encontro depois de pagar? |
| C2 | "Dos 105 € que pagou, quanto é para a zona e quanto é taxa da plataforma?" | Encontra a divisão do preço na página da jornada: preço base 100,00 € + plataforma 5,00 €. | A taxa parece justa ou escondida? |
| C3 | "Na ZCM da Ribeira Fictícia, em que meses e em que dias da semana se pode caçar tordo, e quantos pode abater por dia?" | Encontra a página da zona: 1 nov – 20 fev, quintas, domingos e feriados, máx. 40 por dia. | Chega à página da zona a partir de uma jornada? Os desenhos dos animais ajudam? Percebe "3.º dom. de ago" no pombo-torcaz? |
| C4 | "Procure jornadas de galinhola. E de codorniz." | Encontra a galinhola pela pesquisa nos filtros; na codorniz vê que ainda não há jornadas. | Procura na fila de botões, na barra de pesquisa ou desiste? A mensagem de "ainda não há" é clara? |
| C5 | "Surgiu um imprevisto e já não pode ir à jornada que reservou. Cancele. Antes de confirmar, diga-me quanto dinheiro recebe de volta." | Lê a confirmação e explica: 102,50 € se a vaga for revendida; nada se não for. | Acha a regra justa? Esperava outra coisa (por exemplo, reembolso com X dias de antecedência)? |
| C6 | Moderador, antes: Demo > **Marta** > Terreno > Ler QR > **Bruno Teste Silva** (marca a presença na jornada de hoje); depois Demo > **Bruno** e **Sem rede**. "Está no fim da jornada de hoje, no campo, sem rede. Registe que abateu 2 perdizes." | Vê "Guardado no telemóvel". Depois o moderador põe **Online** e a pessoa vê "Sincronizado". | Encontra "Registar resultado"? Confia que fica guardado sem rede? Percebe "Zero abates"? |

| C7 | Moderador, antes: Perfil > Amigos > Sincronizar contactos. "Vai caçar à ZCM de Vale Fictício a 26/11 com a Ana e a Carla. Reserve para os três, com almoço só para si e para a Ana." | Chega às três senhas com um só pagamento de 340,20 €. | Percebe "Quem vai"? Percebe porque o Eduardo não pode ser escolhido? A tabela de extras por pessoa é clara? |
| C8 | Moderador, antes: entrar como **Eduardo**. "Quer reservar a mesma jornada. Resolva o que for preciso." | Carrega um seguro válido (exemplo "válido") e consegue avançar. | Percebe que a data foi lida do documento? Confia nisso? |

## Tarefas do gestor (PC, como Marta)

| # | Tarefa (ler em voz alta) | Conta como sucesso | Observar |
|---|---|---|---|
| G1 | "Esta época passou a haver galinhola na ZCM de Vale Fictício. Acrescente-a à zona e guarde." | Galinhola acrescentada com 1 nov – 10 fev e guardada. | Encontra a barra de pesquisa? Confia nos valores propostos ou vai confirmar noutro lado? Os dias propostos (qui, dom, feriados) estão certos para a zona dele? |
| G2 | "Publique uma jornada de perdiz-vermelha na ZCM de Vale Fictício para quarta-feira, 2 de dezembro: 8 vagas, 40 € por caçador." | A app recusa a publicação e a pessoa percebe porquê; escolhe uma quinta ou um domingo e publica. | Lê a mensagem? Percebe "rascunho" vs "publicar"? Teria escrito o preço base ou o preço com taxa? |
| G3 | "A jornada de 22/11 é por sorteio e as candidaturas já fecharam. Faça o sorteio e diga-me quem ficou com lugar." | Realiza o sorteio e explica: residentes primeiro, depois os outros, e 4 suplentes. | A regra dos residentes faz sentido? Precisa de mostrar a alguém como o sorteio foi feito (a semente)? |
| G4 | "Quanto é que a câmara vai receber da jornada de 26/11?" | Encontra em Financeiro (ou Relatórios) o valor da entidade (95% do preço base por reserva). | A comissão de 5% para a entidade é aceitável? Falta alguma informação para a contabilidade? |
| G6 | "Na jornada de coelho de 17/12, os residentes do concelho pagam 30 € e há almoço a 12 €. Configure isso." | Preço para residentes 30,00 € e extra "Almoço no local" 12,00 €, guardado. | Encontra "Preços próprios e extras"? Que outros extras ofereceria? |
| G7 | "Vai registar na app a ZCM de Alenquer. Comece a ficha da zona." | Encontra a zona no mapa (ou pela pesquisa), clica nela e vê o perímetro oficial preenchido. | Conhece o número de processo de cor? Confia no perímetro do ICNF? |
| G5 | "Hoje há jornada na Ribeira. O caçador Ana chegou: registe a presença dela com o QR." | Terreno > Ler QR > Ana aparece como "Presente". | Faria isto no telemóvel ou no papel? Quem faz isto no terreno: o gestor, um guarda, o guia? |

## Perguntas no fim (10 min)

Peça uma nota de 1 (nada) a 5 (muito) e o porquê:

1. Foi fácil fazer o que pedi?
2. Confiaria nesta app para pagar uma jornada (caçador) ou para receber os pagamentos (gestor)?
3. Usaria isto em vez de como faz hoje?

E depois, em conversa:

4. O que faltou? O que estava a mais?
5. Houve alguma palavra que não usaria assim? (como "jornada", "revenda", "código de processo", "declaração de abates")

### Perguntas a confirmar (pressupostos do mockup)

- **Dias de caça:** na sua zona, em que dias da semana se caça cada espécie? O mockup propõe quintas, domingos e feriados para a caça menor e todos os dias para a caça maior.
- **Limites diários:** os limites são os do calendário venatório ou cada zona define os seus (mais baixos)?
- **Taxas:** 5% pagos pelo caçador e 5% retidos à entidade. É aceitável? Quem deve pagar?
- **Cancelamento pelo caçador:** só há reembolso se a vaga for revendida (102,5% do preço base, a plataforma retém 2,5%). É justo? Devia haver reembolso com antecedência (por exemplo, até 7 dias antes)?
- **Cancelamento pela entidade:** reembolso integral ao caçador e penalização de 2,5% à entidade. Faz sentido?
- **Sorteio:** residentes e sócios primeiro. Há outras prioridades (idade, quem não foi sorteado no ano anterior)?
- **Declaração de abates:** 48 horas para declarar é razoável? Quem valida no terreno?
- **Gestor:** que documentos é preciso mostrar à plataforma para provar que gere a zona?
- **Preços e extras:** fazem preços diferentes para residentes ou sócios? Que extras vendem hoje (almoço, cão, guia, cartuchos)? Devem ser pagos na app ou no local?
- **Amigos:** o amigo devia aceitar antes de poder ser incluído numa reserva? Quem paga se o amigo cancelar?
- **Documentos:** aceitariam a validade lida automaticamente, ou querem sempre ver o documento?

## Folha de registo (uma por pessoa)

Pessoa: ______  Perfil: caçador / gestor  Telemóvel: ______  Data: ______

| Tarefa | Sozinho / com ajuda / não conseguiu | Tempo | Onde hesitou ou errou | O que disse (citações) |
|---|---|---|---|---|
| C1 / G1 | | | | |
| C2 / G2 | | | | |
| C3 / G3 | | | | |
| C4 / G4 | | | | |
| C5 / G5 | | | | |
| C6 / G6 | | | | |
| C7 / G7 | | | | |
| C8 | | | | |

Notas finais (1–5): fácil ___ confiança ___ usaria ___

Respostas às perguntas a confirmar:

## Depois das sessões

1. Juntar numa lista todos os problemas observados. Para cada um: quantas pessoas o tiveram, e se impediu a tarefa (grave), a atrasou (médio) ou só incomodou (leve).
2. Corrigir primeiro o que impediu tarefas a 2 ou mais pessoas.
3. Atualizar `docs/DECISIONS.md` com as respostas às perguntas a confirmar e transformar os pressupostos confirmados em regras.
