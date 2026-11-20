# 1. Contexto e requisitos

## Quem usa

- **Caçadores**, sobretudo no telemóvel, muitas vezes no campo e com pouca rede.
- **Entidades gestoras** de zonas de caça municipais e turísticas (câmaras, associações, empresas), no computador do escritório e no telemóvel no dia da jornada.
- **Administração da plataforma**: valida entidades e zonas, acompanha pagamentos, responde a reclamações.

## Quanto uso esperamos (para dimensionar)

Estimativas para o primeiro ano, a rever com os primeiros dados:

| | Valor |
|---|---|
| Entidades aderentes | 50 a 150 |
| Zonas | 100 a 300 |
| Caçadores registados | 10 000 a 30 000 |
| Jornadas por época | 3 000 a 8 000 |
| Reservas por época | 40 000 a 100 000 |
| Pico | Abertura de jornadas muito procuradas: centenas de pessoas a tentar reservar no mesmo minuto |

Isto cabe numa base de dados e em dois ou três contentores pequenos. O pico de reservas é o que mais pesa no desenho: as vagas não podem ser vendidas duas vezes.

## O que não pode falhar

| Requisito | Alvo | Como se garante |
|---|---|---|
| Não vender a mesma vaga duas vezes | Nunca | Retenção de vaga numa transação com bloqueio da linha da jornada (ver [03-dados](03-dados.md)) |
| Dinheiro certo ao cêntimo | Sempre | Valores em cêntimos inteiros; movimentos só acrescentados, nunca editados; testes das regras (já existem no mockup) |
| Declarar abates sem rede | Sempre | PWA com service worker; a declaração fica no telemóvel e é enviada quando houver rede |
| Disponibilidade | 99,5% por mês (cerca de 3,5 h de falha) | Dois contentores em zonas diferentes, base de dados Multi-AZ, publicação sem paragem |
| Tempo de resposta | 95% dos pedidos abaixo de 300 ms | Índices, cache do mapa do ICNF, CDN para a app |
| Dados pessoais na UE | Sempre | Região AWS em Espanha; prestadores com dados na UE |
| Acessibilidade | WCAG 2.2 AA | Revisão em cada ecrã novo; testes automáticos com axe |

## Restrições

- Português europeu em todo o lado; valores em euros e datas DD/MM/AAAA.
- Equipa pequena: preferir serviços geridos a servidores para manter.
- Pagamentos por meios usados em Portugal: MB WAY e referência Multibanco primeiro, cartão depois.
- Os documentos dos caçadores (licença, seguro, carta) são dados pessoais: acesso restrito e prazo de conservação definido.
- As regras do calendário venatório mudam por época: têm de ser dados editáveis, não código.

## Fora do produto inicial

- Apps nativas nas lojas (a PWA instala-se a partir do browser; rever quando houver pedidos para notificações no iPhone com a app fechada).
- Alojamento.
- Ligação direta aos sistemas internos do ICNF para licenças (não há API pública conhecida; ver [02-solucao](02-solucao.md)).
