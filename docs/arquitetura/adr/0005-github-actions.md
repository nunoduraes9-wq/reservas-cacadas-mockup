# 0005. GitHub Actions para CI/CD, com entrada na AWS por OIDC

**Estado:** aceite (a parte do mockup já está em uso)

## Contexto

O código já está no GitHub. Queremos verificações em cada pull request e publicação automática, sem guardar chaves da AWS no GitHub.

## Decisão

- GitHub Actions para tudo: verificar, construir imagens, aplicar Terraform e publicar.
- Ambientes do GitHub (`testes`, `producao`), com aprovação obrigatória para produção.
- Acesso à AWS por OIDC: a CI assume um papel IAM só válido para este repositório e esta branch, com credenciais que duram uma hora.
- As imagens são construídas uma vez e promovidas de testes para produção sem nova construção.

## Alternativas

- **GitLab CI, CircleCI:** obrigariam a mudar o repositório ou a manter mais uma ferramenta.
- **AWS CodePipeline:** bem integrado na AWS, mas mais difícil de ler e de correr localmente.
- **Chaves de acesso da AWS guardadas como segredos do GitHub:** mais simples de montar, mas uma fuga dá acesso permanente à conta.

## Consequências

- O mockup já tem CI (`.github/workflows/ci.yml`): tipos, testes, build, diagramas e imagem Docker.
- Os minutos gratuitos do GitHub chegam para o ritmo atual; se não chegarem, um runner próprio na AWS resolve.
