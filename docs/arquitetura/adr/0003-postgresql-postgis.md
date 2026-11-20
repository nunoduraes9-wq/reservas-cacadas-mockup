# 0003. PostgreSQL com PostGIS

**Estado:** aceite

## Contexto

Precisamos de transações fortes (vagas e dinheiro), de dados geográficos (perímetros das zonas, local das declarações) e de uma fila de tarefas com prazos.

## Decisão

PostgreSQL 16 no Amazon RDS, com PostGIS. A fila de tarefas (pg-boss) usa a mesma base de dados.

## Alternativas

- **DynamoDB:** escala sem limites, mas as reservas com várias pessoas e os relatórios ficam muito mais difíceis, e não há dados geográficos.
- **MySQL:** serviria para os dados, mas o suporte geográfico é mais fraco do que o PostGIS.
- **Redis ou SQS para a fila:** mais uma peça para manter. Com a fila no PostgreSQL, criar a reserva e agendar a libertação da vaga acontecem na mesma transação.

## Consequências

- Uma só peça com estado para fazer cópias de segurança e recuperar.
- Se a fila crescer muito, pode passar para SQS sem mudar o resto.
