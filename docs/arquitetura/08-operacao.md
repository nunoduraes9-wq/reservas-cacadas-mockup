# 8. Operação

## Monitorização

| O quê | Ferramenta |
|---|---|
| Logs da API e das tarefas (JSON, com o identificador do pedido) | CloudWatch Logs, guardados 30 dias |
| Métricas e rastreio de pedidos | OpenTelemetry, enviado para CloudWatch / X-Ray |
| Erros na app (browser) | Sentry, sem dados pessoais nos eventos |
| Disponibilidade vista de fora | Verificação sintética a cada minuto: abrir a app, pesquisar, chamar `/saude` |

## Alarmes

Vão para o canal da equipa e, fora de horas, para o telemóvel de quem está de serviço.

| Alarme | Quando |
|---|---|
| Erros 5xx na API | Mais de 1% dos pedidos em 5 minutos |
| Latência | p95 acima de 800 ms durante 10 minutos |
| Pagamentos | Nenhum webhook do prestador em 30 minutos com pagamentos pendentes |
| Fila de tarefas | Tarefas atrasadas mais de 5 minutos (vagas que não são libertadas a tempo) |
| Base de dados | CPU acima de 80%, espaço livre abaixo de 15%, ligações perto do limite |
| ICNF | O serviço do mapa falha há mais de 1 hora (a app continua a funcionar com a cache) |

## Objetivos de serviço

| | Objetivo |
|---|---|
| Disponibilidade da API | 99,5% por mês |
| Reservas confirmadas depois do pagamento aprovado | 99% em menos de 30 segundos |
| Declarações feitas sem rede que chegam ao servidor | 100% quando o telemóvel volta a ter rede |

## Custos (ordem de grandeza, por mês)

| Recurso | Testes | Produção |
|---|---|---|
| ECS Fargate (API e tarefas) | 25 € | 70 € |
| RDS PostgreSQL | 30 € (instância única) | 120 € (Multi-AZ) |
| Balanceador e WAF | 25 € | 35 € |
| S3, CloudFront, transferências | 5 € | 20 € |
| CloudWatch, Secrets Manager, KMS | 10 € | 25 € |
| **Total aproximado** | **95 €** | **270 €** |

Não inclui o prestador de pagamentos (comissão por transação), a faturação, os SMS nem a leitura de documentos (cêntimos por página). Para baixar custos no início: desligar o ambiente de testes fora do horário de trabalho e usar endpoints da VPC em vez de NAT Gateway.

## Procedimentos (runbooks)

Um documento curto para cada situação, guardado junto ao código:

- Pagamento aprovado no prestador mas reserva não confirmada (reprocessar o webhook).
- Restaurar a base de dados para um momento anterior.
- Voltar à versão anterior da API ou da app.
- O serviço do ICNF está em baixo.
- Suspeita de acesso indevido a documentos.
