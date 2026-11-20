# Caderno de arquitetura

Como passar do mockup ao produto real: que peças, onde correm, como se constroem e publicam, e porquê. O mockup corre só no browser; tudo o que está aqui é a proposta para o produto, salvo onde diz "já existe".

| | Capítulo | Resumo |
|---|---|---|
| 1 | [Contexto e requisitos](01-contexto.md) | Para quem, quanto uso esperamos, o que não pode falhar |
| 2 | [Solução](02-solucao.md) | Componentes, integrações (ICNF, pagamentos, leitura de documentos) e fluxos principais |
| 3 | [Dados](03-dados.md) | PostgreSQL com PostGIS, auditoria, cópias de segurança, retenção |
| 4 | [Docker](04-docker.md) | Imagens, ambiente local com Docker Compose, o Dockerfile do mockup |
| 5 | [Terraform](05-terraform.md) | Infraestrutura na AWS como código, módulos e ambientes |
| 6 | [CI/CD](06-ci-cd.md) | GitHub Actions: verificações, imagens, publicação por ambiente |
| 7 | [Segurança e RGPD](07-seguranca-rgpd.md) | Contas, segredos, documentos pessoais, direitos dos titulares |
| 8 | [Operação](08-operacao.md) | Monitorização, alertas, objetivos de serviço, custos |
| — | [Decisões (ADR)](adr/) | Uma página por decisão, com as alternativas que ficaram de fora |

## Em resumo

- **Uma app web instalável (PWA)** para o caçador, a entidade e a administração, feita com o código do mockup. Funciona sem rede no terreno.
- **Uma API e um processo de tarefas** em Node.js/TypeScript, no mesmo repositório e com as regras do mockup (`src/domain`) passadas para um pacote partilhado.
- **PostgreSQL com PostGIS** para os dados e os perímetros das zonas, e S3 para os documentos.
- **AWS na região de Espanha (eu-south-2)**, com os dados sempre na UE. A infraestrutura é criada com Terraform.
- **GitHub Actions** verifica cada alteração e publica primeiro em testes e depois em produção, com aprovação manual.
- **Integrações:** zonas de caça do ICNF (serviço público), um prestador de pagamentos português (MB WAY e Multibanco), leitura automática de documentos e avisos por e-mail, SMS e push.

## Diagramas

As fontes estão em [diagramas/](diagramas/) (PlantUML), com as imagens SVG ao lado.

- [Contexto](diagramas/contexto.svg)
- [Contentores](diagramas/contentores.svg)
- [Implantação na AWS](diagramas/implantacao.svg)
- [Reserva com pagamento (sequência)](diagramas/reserva-pagamento.svg)
- [Pipeline de CI/CD](diagramas/pipeline.svg)
