# 0002. Monólito modular em vez de microsserviços

**Estado:** aceite

## Contexto

O volume esperado é pequeno (ver [01-contexto](../01-contexto.md)) e a equipa também. As regras que importam (vagas, dinheiro, revenda) atravessam vários módulos e precisam de transações.

## Decisão

Uma API e um processo de tarefas, construídos a partir do mesmo código e da mesma imagem, sobre uma única base de dados. O código está dividido em módulos com fronteiras claras (`contas`, `zonas`, `jornadas`, `reservas`, `pagamentos`, `terreno`, `financeiro`, `admin`); um módulo só fala com outro pela sua interface, nunca pelas tabelas.

## Alternativas

- **Microsserviços:** independência de publicação e de escala, mas transações distribuídas para reservar e pagar, mais infraestrutura e mais pontos de falha. Não compensa a este volume.
- **Funções serverless (Lambda) por endpoint:** custo baixo em repouso, mas arranques a frio no pico de reservas e tarefas agendadas mais difíceis de testar localmente.

## Consequências

- Uma reserva com pagamento é uma transação normal de PostgreSQL.
- Se um módulo precisar de escalar à parte (por exemplo, a leitura de documentos), já tem uma fronteira e pode passar para um serviço próprio.
