# 3. Dados

## Base de dados

PostgreSQL 16 no Amazon RDS, com a extensão PostGIS. Ver [ADR 0003](adr/0003-postgresql-postgis.md).

As tabelas seguem o modelo do mockup (`src/domain/types.ts`): `utilizador`, `perfil_cacador`, `documento`, `amizade`, `entidade`, `zona` (com `perimetro geometry(Polygon, 4326)`), `calendario_especie`, `jornada`, `preco_grupo`, `extra`, `candidatura`, `reserva`, `reserva_extra`, `pagamento`, `presenca`, `declaracao`, `movimento` (o livro financeiro), `reclamacao`, `auditoria`.

Regras que a base de dados garante, além do código:

- **Vagas:** a contagem de reservas que ocupam vaga é feita com a linha da jornada bloqueada (`FOR UPDATE`). Um índice único parcial impede duas reservas ativas do mesmo caçador na mesma jornada.
- **Dinheiro:** valores em cêntimos (`integer`). A tabela `movimento` só aceita `INSERT`: correções são novos movimentos com sinal contrário, como no mockup.
- **Idempotência:** os webhooks de pagamento e as declarações enviadas depois de estar sem rede têm uma chave única; repetir o pedido não duplica nada.
- **Zonas:** o perímetro é validado com `ST_IsValid` e a área aproximada mostrada antes da reserva é calculada a partir dele (`ST_Centroid` mais um raio), sem nunca enviar o polígono à app.

## Histórico de alterações

Cada ação de negócio grava uma linha em `auditoria` (quem, quando, o quê, valor antes e depois), na mesma transação da alteração. É o que o mockup já faz em `audit()`. A administração consulta tudo; cada entidade vê só as suas linhas.

## Migrações

Migrações em SQL versionado (Drizzle Kit ou node-pg-migrate), no repositório. A pipeline aplica-as antes de publicar a nova versão da API. Regra: cada migração tem de funcionar com a versão anterior da API ainda a correr (acrescentar colunas primeiro, retirar só numa versão seguinte), para não haver paragem.

## Cópias de segurança

| | Valor |
|---|---|
| Cópias automáticas do RDS | Diárias, guardadas 14 dias, com recuperação a qualquer momento (PITR) |
| Cópia mensal | Guardada 12 meses noutra conta AWS (só leitura) |
| S3 | Versões ativas; regra de ciclo de vida para documentos apagados (30 dias) |
| Perda máxima de dados (RPO) | 5 minutos |
| Tempo para recuperar (RTO) | 2 horas |
| Ensaio de recuperação | Uma vez por trimestre, para o ambiente de testes |

## Conservação

| Dados | Quanto tempo | Porquê |
|---|---|---|
| Documentos de caçadores (licença, seguro) | Até 12 meses depois de caducarem | Provar a verificação em caso de reclamação |
| Reservas, pagamentos, movimentos | 10 anos | Obrigações fiscais |
| Declarações de abates | Sem prazo, mas anonimizadas ao fim de 5 anos | Estatística cinegética |
| Auditoria | 5 anos | Resolução de litígios |
| Contas apagadas pelo titular | Dados pessoais apagados em 30 dias; o que a lei obriga a guardar fica anonimizado | RGPD |

## Dados para estatística

Uma vista materializada por época (abates por espécie e zona, ocupação, valor transacionado), atualizada todas as noites. Alimenta os relatórios da entidade e da administração e, mais tarde, o envio ao ICNF (UC-R16). Os valores declarados e os validados ficam separados, e "zero abates" conta à parte de "sem resposta".
