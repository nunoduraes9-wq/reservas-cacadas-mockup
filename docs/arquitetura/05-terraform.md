# 5. Infraestrutura como código (Terraform)

Toda a infraestrutura da AWS é criada e alterada com Terraform, a partir do repositório. Ninguém cria recursos à mão na consola, exceto em emergência (e nesse caso a alteração passa para o código no mesmo dia). Ver [ADR 0004](adr/0004-aws-e-terraform.md).

![Implantação](diagramas/implantacao.svg)

## Contas e ambientes

| Conta AWS | Para quê |
|---|---|
| `jornada-gestao` | Organização, faturação, utilizadores (IAM Identity Center), estado do Terraform |
| `jornada-testes` | Ambiente de testes (`staging`), igual à produção mas mais pequeno, com dados fictícios |
| `jornada-producao` | Produção |
| `jornada-copias` | Só as cópias de segurança mensais, sem acesso de escrita a partir das outras |

Contas separadas limitam o que um erro pode estragar: um comando no ambiente de testes não chega à produção.

## Estrutura do código

```text
infra/
  modulos/
    rede/            VPC, subredes públicas e privadas em 2 zonas, endpoints para S3 e ECR
    base-dados/      RDS PostgreSQL + PostGIS, Multi-AZ em produção, parâmetros, alarmes
    servico-ecs/     serviço Fargate (API ou tarefas), auto scaling, logs
    balanceador/     ALB, certificado ACM, WAF
    site/            S3 + CloudFront para a app, cabeçalhos de segurança
    ficheiros/       buckets de documentos e fotografias, cifra KMS, ciclo de vida
    monitorizacao/   alarmes CloudWatch, painel, avisos por e-mail
  ambientes/
    testes/          main.tf, variaveis.tfvars, backend.tf
    producao/        main.tf, variaveis.tfvars, backend.tf
```

Os ambientes só chamam módulos com valores diferentes (tamanho da base de dados, número de contentores, domínio). Exemplo:

```hcl
module "base_dados" {
  source            = "../../modulos/base-dados"
  nome              = "jornada-producao"
  classe            = "db.t4g.medium"
  multi_az          = true
  dias_de_copias    = 14
  subredes          = module.rede.subredes_privadas
  acesso_a_partir_de = [module.api.grupo_seguranca, module.tarefas.grupo_seguranca]
}

module "api" {
  source       = "../../modulos/servico-ecs"
  nome         = "api"
  imagem       = "${var.registo}/jornada-api:${var.versao}"
  cpu          = 512
  memoria      = 1024
  minimo       = 2
  maximo       = 6
  porta        = 3000
  segredos     = { DATABASE_URL = module.base_dados.segredo_ligacao }
  balanceador  = module.balanceador.grupo_api
}
```

## Estado e bloqueio

- Estado remoto num bucket S3 da conta de gestão, com versões e cifra, uma chave por ambiente.
- Bloqueio com uma tabela DynamoDB, para dois `apply` não correrem ao mesmo tempo.
- Versões fixas do Terraform (`required_version`) e dos providers (`.terraform.lock.hcl` no repositório).

## Como se altera a infraestrutura

1. Alterar o código numa branch e abrir um pull request.
2. A CI corre `terraform fmt -check`, `terraform validate`, `tflint` e `checkov` (regras de segurança) e publica no pull request o `terraform plan` de cada ambiente.
3. Revisão por outra pessoa, que lê o plano e não só o código.
4. Ao juntar ao `master`, a CI aplica em testes. A produção é aplicada pelo mesmo plano, depois de aprovação manual no ambiente `producao` do GitHub.

A CI entra na AWS por OIDC (sem chaves guardadas no GitHub), com um papel que só pode ser assumido a partir deste repositório e desta branch.

## Segredos

Os segredos (palavra-passe da base de dados, chaves do prestador de pagamentos, da faturação e de SMS) ficam no AWS Secrets Manager. O Terraform cria o segredo e dá acesso ao serviço; o valor é posto à mão uma vez ou gerado pelo próprio Terraform (base de dados) e nunca aparece no código nem no estado em texto simples.
