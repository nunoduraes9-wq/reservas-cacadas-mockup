# 2. Solução

![Contentores](diagramas/contentores.svg)

## Componentes

| Componente | Tecnologia | Faz |
|---|---|---|
| **App web (PWA)** | React + TypeScript + Vite (o código do mockup), Workbox para o modo sem rede | Os três portais: caçador, entidade, administração. Instala-se no telemóvel. |
| **API** | Node.js 20 + Fastify + TypeScript, validação com Zod | Regras de negócio, autenticação, permissões. Expõe REST/JSON com OpenAPI. |
| **Tarefas** | O mesmo código da API, noutro processo, com pg-boss (fila em PostgreSQL) | Prazos: libertar vagas não pagas, fechar revendas, marcar ausentes, sorteios agendados, envio de avisos, leitura de documentos. |
| **Base de dados** | PostgreSQL 16 + PostGIS (Amazon RDS) | Dados, perímetros das zonas, fila de tarefas, histórico de alterações. |
| **Ficheiros** | Amazon S3, cifrado | Documentos dos caçadores e das entidades, fotografias das zonas, exportações. |
| **CDN** | Amazon CloudFront | Serve a app e as fotografias; cache do mapa do ICNF. |

Escolhemos um **monólito modular** (uma API, um processo de tarefas, uma base de dados) em vez de microsserviços: a equipa é pequena e o volume cabe folgado. Os módulos (`contas`, `zonas`, `jornadas`, `reservas`, `pagamentos`, `terreno`, `financeiro`, `admin`) não leem as tabelas uns dos outros, por isso podem ser separados mais tarde se for preciso. Ver [ADR 0002](adr/0002-monolito-modular.md).

### Reaproveitar o mockup

- `src/domain` já tem as regras com testes (preços, revenda pela ordem dos cancelamentos, sorteio com semente, calendário venatório, declarações de abates). Passa a ser o pacote `@jornada/dominio`, usado pela API e pela app. A API é a única que grava; a app usa o pacote para mostrar cálculos antes de enviar.
- Os ecrãs passam a chamar a API em vez do store local. O store (Zustand) fica só para o estado do ecrã e para a fila sem rede.
- O menu de demonstração, o relógio simulado e os dados fictícios ficam apenas no ambiente de testes.

## Integrações

| Com quem | Para quê | Como |
|---|---|---|
| **ICNF: zonas de caça** | Mapa oficial; importar nome, tipo e perímetro pelo número de processo; comparar ao validar a zona | Serviço público ArcGIS `BDG/zonas_caca` (já usado no mockup). Em produção, passa por um proxy com cache de 24 h na CDN, para não depender da disponibilidade do ICNF nem o sobrecarregar. Ver [ADR 0006](adr/0006-icnf-servico-publico.md). |
| **Prestador de pagamentos** | MB WAY, referência Multibanco, cartão; reembolsos | Um prestador português com API e webhooks (por exemplo SIBS Gateway, easypay ou ifthenpay; escolher por preço por transação e suporte a reembolsos parciais). A API cria o pedido; a confirmação chega por webhook assinado e é idempotente. |
| **Faturação** | Fatura-recibo de cada pagamento | Software de faturação certificado pela AT com API (por exemplo InvoiceXpress ou Moloni). A plataforma não emite faturas por si. |
| **Leitura de documentos** | Ler número, titular e validade da licença, do seguro e da carta | Amazon Textract (região da UE) com regras próprias por tipo de documento. Se a confiança for baixa, o documento vai para revisão manual na administração (UC-R10). |
| **Autenticação** | Contas, sessões, recuperação de acesso | Amazon Cognito; opção de entrar com Chave Móvel Digital (autenticação.gov, por SAML) para quem quiser. |
| **Avisos** | E-mail, SMS, notificações push | Amazon SES (e-mail), um prestador de SMS com números portugueses, Web Push. |
| **Contactos do telemóvel** | Encontrar amigos que já usam a app | Contact Picker API do browser (Android). Só se enviam ao servidor os números, normalizados e com hash; os que não correspondem a ninguém são descartados. No iPhone, o caçador procura o amigo pelo número. |

## Fluxos principais

### Reservar e pagar (com amigos)

![Reserva com pagamento](diagramas/reserva-pagamento.svg)

1. A app pede a reserva para o caçador e os amigos escolhidos, com os extras de cada um.
2. A API verifica tudo numa só transação: licença e seguro de cada pessoa, vagas livres (com `SELECT … FOR UPDATE` na jornada), reservas repetidas. Se uma pessoa falhar, não se reserva ninguém.
3. Cria as reservas em "pendente de pagamento" com prazo e agenda a tarefa que liberta as vagas se o prazo passar.
4. Pede o pagamento ao prestador e devolve à app o estado "pedido enviado".
5. O prestador chama o webhook; a API confirma as reservas, regista os movimentos financeiros e pede a fatura.
6. A app recebe a confirmação (por consulta periódica curta ou por push) e mostra as senhas.

### Sem rede no terreno

- O service worker guarda a app e os dados da jornada do dia (senha, mapa, espécies permitidas).
- Uma declaração feita sem rede fica no IndexedDB com um identificador gerado no telemóvel. Quando há rede, é enviada; a API aceita o mesmo identificador só uma vez.
- Reservar, pagar, cancelar e carregar documentos precisam de rede (como no mockup) e a app di-lo antes de a pessoa tentar.

### Documentos

1. O caçador tira uma fotografia ou escolhe um PDF; vai diretamente para o S3 com um URL assinado de curta duração.
2. Uma tarefa lê o documento, compara o titular com a conta e verifica a validade.
3. Se tudo bater certo, fica verificado e atualiza a validade da licença ou do seguro. Se não, fica rejeitado com o motivo. Se não houver certeza, vai para revisão manual.
