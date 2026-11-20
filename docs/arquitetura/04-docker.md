# 4. Docker

## O que já existe: a imagem do mockup

O [Dockerfile](../../Dockerfile) na raiz constrói o mockup e serve-o com nginx:

1. **Etapa `build`** (`node:20-alpine`): `npm ci`, testes e `npm run build`. Se um teste falhar, a imagem não é criada.
2. **Etapa final** (`nginx:1.27-alpine`): só os ficheiros de `dist/` e a [configuração do nginx](../../docker/nginx.conf). A imagem final não tem Node nem código fonte (cerca de 25 MB).

O nginx corre na porta 8080, devolve `index.html` a qualquer caminho da app (para as rotas do React Router funcionarem ao recarregar), guarda em cache longa os ficheiros com hash no nome e acrescenta cabeçalhos de segurança.

Para correr:

```bash
docker compose up --build
```

Depois, abrir http://localhost:8080. A CI constrói a mesma imagem em cada push e, no `master`, publica-a no GitHub Container Registry (`ghcr.io/<conta>/reservas-cacadas-mockup`).

## Produto real: três imagens

| Imagem | Base | Conteúdo |
|---|---|---|
| `jornada-web` | nginx | A app (PWA) já construída. Em produção os ficheiros vão para o S3 + CloudFront; a imagem serve para testes locais e para ambientes de demonstração. |
| `jornada-api` | `node:20-alpine` | A API. Arranca com `node dist/api.js`. Utilizador sem privilégios, sistema de ficheiros só de leitura. |
| `jornada-tarefas` | a mesma imagem da API | Arranca com `node dist/tarefas.js`. Uma imagem, dois comandos: as duas versões nunca ficam desencontradas. |

Regras para todas as imagens:

- Construção em várias etapas; nada de ferramentas de compilação na imagem final.
- Versões fixas das imagens base (com o digest no Dockerfile do produto) e atualizadas pelo Dependabot.
- Utilizador sem privilégios (`USER node` ou `nginx`).
- Sem segredos na imagem: chegam como variáveis de ambiente a partir do AWS Secrets Manager.
- `HEALTHCHECK` e um endpoint `/saude` na API (verifica a ligação à base de dados).
- Análise de vulnerabilidades na CI (Trivy); uma vulnerabilidade crítica com correção disponível bloqueia a publicação.
- Etiqueta com o SHA do commit; `latest` nunca é usado para publicar.

## Ambiente local do produto (Docker Compose)

Para quem desenvolve, um `compose.yaml` com tudo o que a API precisa, sem contas na AWS:

| Serviço | Imagem | Substitui |
|---|---|---|
| `db` | `postgis/postgis:16-3.4` | RDS |
| `s3` | `minio/minio` | S3 |
| `mail` | `axllent/mailpit` | SES (os e-mails ficam visíveis em http://localhost:8025) |
| `api` | construída localmente, com recarregamento | — |
| `tarefas` | idem | — |
| `web` | `vite` em modo de desenvolvimento | CloudFront |

O prestador de pagamentos e a leitura de documentos têm versões falsas no próprio código (como no mockup), ligadas por variável de ambiente.
