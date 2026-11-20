# 6. CI/CD

![Pipeline](diagramas/pipeline.svg)

## O que já existe: CI do mockup

O workflow [.github/workflows/ci.yml](../../.github/workflows/ci.yml) corre em cada push e em cada pull request:

| Job | Passos |
|---|---|
| `verificar` | `npm ci`, verificação de tipos (`tsc`), testes (Vitest), build; guarda o `dist/` como artefacto |
| `diagramas` | Gera os SVG de todos os `.puml` de `docs/` com o PlantUML e guarda-os como artefacto |
| `imagem` | Constrói a imagem Docker; no `master`, publica-a no GitHub Container Registry com a etiqueta do commit |

O job `imagem` só corre se `verificar` passar.

## Produto real

### Branches

- `master` é sempre publicável. Ninguém faz push direto: tudo entra por pull request, com a CI a passar e uma revisão.
- Branches curtas por alteração (`funcionalidade/reserva-em-grupo`, `correcao/prazo-transferencia`).
- Versões com etiquetas `vAAAA.MM.N` (por exemplo `v2027.01.2`), criadas quando se publica em produção.

### Em cada pull request

1. Formatação e lint (ESLint, Prettier).
2. Verificação de tipos.
3. Testes unitários (as regras de `@jornada/dominio`) e testes da API contra um PostgreSQL de verdade (serviço do GitHub Actions).
4. Testes de ponta a ponta com Playwright nos 9 cenários de demonstração, contra a API e a app a correr na CI.
5. Testes de acessibilidade (axe) nos ecrãs principais.
6. Construção das imagens e análise com Trivy.
7. Análise de dependências (Dependabot, `npm audit`) e de código (CodeQL).
8. `terraform plan`, quando a pasta `infra/` muda.

### Ao juntar ao `master`

1. Constrói e publica as imagens no Amazon ECR, com a etiqueta do commit.
2. Aplica as migrações da base de dados no ambiente de testes.
3. Atualiza os serviços ECS de testes (publicação gradual: os contentores novos só recebem tráfego depois de passarem a verificação de saúde).
4. Envia a app para o S3 de testes e limpa a cache do CloudFront.
5. Corre os testes de fumo (login, pesquisa, uma reserva com pagamento falso) contra o ambiente de testes.

### Para produção

1. Alguém cria a etiqueta de versão.
2. O ambiente `producao` do GitHub pede aprovação a uma segunda pessoa.
3. Os mesmos passos que em testes, com **as mesmas imagens** (não se volta a construir).
4. Se os alarmes de erro subirem nos 15 minutos seguintes, o ECS volta sozinho à versão anterior (circuit breaker com rollback). A app volta atrás republicando a versão anterior do S3.

### Segredos da CI

- Entrada na AWS por OIDC, sem chaves longas.
- Os únicos segredos no GitHub são os que não podem ir para a AWS (por exemplo, o token do Codecov, se for usado).
- Os workflows fixam as ações por versão e o Dependabot atualiza-as.

### Tempo de pipeline

Alvo: menos de 10 minutos do push ao ambiente de testes. A cache do npm e das camadas do Docker é obrigatória para lá chegar.
