# Casos de uso

Os diagramas estão em PlantUML (`.puml`). As imagens `.svg` ao lado são geradas a partir deles. Para as gerar de novo:

```bash
java -jar plantuml.jar -tsvg -charset UTF-8 docs/casos-de-uso/*.puml
```

A CI também as gera em cada push e guarda-as como artefacto (ver [06-ci-cd](../arquitetura/06-ci-cd.md)). Para editar no VS Code, a extensão "PlantUML" mostra a pré-visualização.

Os casos de uso com fundo branco e a marca «produto» ainda não existem no mockup: são do produto real. Quando uma funcionalidade nova entra no mockup ou no plano, o caso de uso entra aqui na mesma alteração.

| Diagrama | O que mostra |
|---|---|
| [Visão geral](visao-geral.svg) ([fonte](00-visao-geral.puml)) | Os atores e os grandes blocos do sistema |
| [Caçador](cacador.svg) ([fonte](01-cacador.puml)) | App do caçador: pesquisa, reserva em grupo, extras, documentos, amigos, terreno |
| [Entidade gestora](entidade.svg) ([fonte](02-entidade.puml)) | Portal da entidade: zonas, ICNF, jornadas, preços, inscritos, terreno, finanças |
| [Administração](administracao.svg) ([fonte](03-administracao.puml)) | Backoffice: validações, pagamentos, reclamações e sugestões, auditoria |
| [Sistema](sistema.svg) ([fonte](04-sistema.puml)) | O que acontece sozinho: prazos, revendas, ausências, rede |
| [Produto real](produto-real.svg) ([fonte](10-produto-real.puml)) | O que falta para o produto: contas, pagamentos reais, faturação, avisos, RGPD, operação |

## Lista

### Caçador

| ID | Caso de uso | Onde | Estado |
|---|---|---|---|
| UC-C01 | Pesquisar jornadas com várias espécies, regiões e modalidades ao mesmo tempo | Pesquisar | Mockup |
| UC-C02 | Ver jornadas no mapa, com as zonas de caça oficiais do ICNF | Pesquisar > Mapa | Mockup |
| UC-C03 | Consultar a zona e o calendário de caça de cada espécie | Zona | Mockup |
| UC-C04 | Consultar a jornada: o seu preço, os extras e os critérios | Jornada | Mockup |
| UC-C05 | Verificar licença e seguro (sempre obrigatórios) | Admissão | Mockup |
| UC-C06 | Reservar e pagar (MB WAY ou transferência) | Reserva e pagamento | Mockup (pagamento simulado) |
| UC-C07 | Reservar também para amigos, com um só pagamento | Reserva e pagamento | Mockup |
| UC-C08 | Escolher extras por pessoa (almoço no local, cão, guia…) | Reserva e pagamento | Mockup |
| UC-C09 | Candidatar-se a um sorteio | Admissão | Mockup |
| UC-C10 | Pagar a vaga ganha no sorteio | Reservas | Mockup |
| UC-C11 | Cancelar a reserva (reembolso só se a vaga for revendida) | Reserva | Mockup |
| UC-C12 | Ver as reservas e a senha com QR | Reservas | Mockup |
| UC-C13 | Carregar documento, lido e verificado automaticamente | Perfil | Mockup (leitura simulada) |
| UC-C14 | Sincronizar contactos do telemóvel e gerir amigos | Perfil | Mockup |
| UC-C15 | Mostrar o QR no ponto de encontro | Jornada (terreno) | Mockup |
| UC-C16 | Declarar abates, também sem rede | Jornada (terreno) | Mockup |
| UC-C17 | Reclamar de uma reserva | Reserva | Mockup |
| UC-C18 | Enviar sugestão ou reclamação sobre a app | Perfil > Reclamações e sugestões | Mockup |
| UC-C19 | Adicionar a jornada ao calendário do telemóvel | Reserva confirmada | Mockup |

### Entidade gestora

| ID | Caso de uso | Estado |
|---|---|---|
| UC-E01 | Consultar o painel | Mockup |
| UC-E02 | Criar ou editar zona | Mockup |
| UC-E03 | Escolher a zona no mapa do ICNF (clicar nela, ou procurar pelo nome ou pelo processo): nome, processo, tipo e perímetro preenchidos sozinhos | Mockup (serviço real do ICNF) |
| UC-E04 | Definir o calendário de caça de cada espécie | Mockup |
| UC-E05 | Criar e publicar jornada | Mockup |
| UC-E06 | Verificar a data no calendário da zona | Mockup |
| UC-E07 | Definir o preço, preços para residentes e sócios, e extras | Mockup |
| UC-E08 | Cancelar jornada | Mockup |
| UC-E09 | Consultar inscritos e documentos | Mockup |
| UC-E10 | Realizar sorteio | Mockup |
| UC-E11 | Registar presença por código ou QR | Mockup |
| UC-E12 | Validar ou corrigir a declaração de abates | Mockup |
| UC-E13 | Acompanhar a revenda | Mockup |
| UC-E14 | Consultar o financeiro e exportar CSV | Mockup |
| UC-E15 | Consultar relatórios | Mockup |
| UC-E16 | Consultar o histórico | Mockup |
| UC-E17 | Enviar sugestão ou reclamação sobre a app | Mockup |

### Administração

| ID | Caso de uso | Estado |
|---|---|---|
| UC-A01 | Visão geral | Mockup |
| UC-A02 | Validar entidade | Mockup |
| UC-A03 | Validar zona | Mockup |
| UC-A04 | Comparar a zona com o registo do ICNF | Mockup (serviço real do ICNF) |
| UC-A05 | Suspender entidade | Mockup |
| UC-A06 | Confirmar transferência recebida | Mockup |
| UC-A07 | Marcar reembolso como pago | Mockup |
| UC-A08 | Responder a reclamações e sugestões | Mockup |
| UC-A09 | Consultar estatísticas | Mockup |
| UC-A10 | Consultar auditoria | Mockup |

### Sistema

| ID | Caso de uso | Estado |
|---|---|---|
| UC-S01 | Libertar a vaga não paga no fim do prazo | Mockup (relógio simulado) |
| UC-S02 | Confirmar o pagamento MB WAY aprovado | Mockup (simulado) |
| UC-S03 | Oferecer a vaga livre ao suplente seguinte | Mockup |
| UC-S04 | Fechar as revendas no início da jornada | Mockup |
| UC-S05 | Marcar ausentes no fim da jornada | Mockup |
| UC-S06 | Enviar as declarações guardadas sem rede | Mockup |
| UC-S07 | Bloquear as ações que precisam de rede | Mockup (segue a rede real do telemóvel) |

### Produto real (ainda não no mockup)

| ID | Caso de uso |
|---|---|
| UC-R01 | Criar conta e confirmar e-mail e telemóvel |
| UC-R02 | Iniciar sessão com palavra-passe ou Chave Móvel Digital |
| UC-R03 | Recuperar acesso |
| UC-R04 | Gerir os utilizadores da entidade (gestores, guardas) |
| UC-R05 | Exportar ou apagar os meus dados (RGPD) |
| UC-R06 | Pagar com MB WAY, referência Multibanco ou cartão, através de um prestador |
| UC-R07 | Emitir fatura-recibo |
| UC-R08 | Devolver reembolsos por transferência SEPA |
| UC-R09 | Pagar às entidades (liquidação periódica) |
| UC-R10 | Rever à mão um documento que a leitura automática não conseguiu confirmar |
| UC-R11 | Receber avisos: jornada nova, sorteio, pagamento, lembrete |
| UC-R12 | Entrar em lista de espera |
| UC-R13 | Avaliar jornada e zona |
| UC-R14 | Convidar um amigo que ainda não usa a app |
| UC-R15 | Registar presenças sem rede (app do guarda) |
| UC-R16 | Enviar os dados de abates ao ICNF |
| UC-R17 | Monitorizar, alertar e recuperar de falhas |
| UC-R18 | Publicar uma nova versão sem parar o serviço |
