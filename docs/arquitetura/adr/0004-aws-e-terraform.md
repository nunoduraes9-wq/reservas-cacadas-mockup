# 0004. AWS em Espanha, gerida com Terraform

**Estado:** aceite

## Contexto

Os dados pessoais têm de ficar na UE e a latência para Portugal deve ser baixa. A equipa quer serviços geridos e uma infraestrutura que se possa refazer de raiz.

## Decisão

- AWS, região `eu-south-2` (Espanha) para tudo o que guarda dados. Serviços que ainda não existam nessa região (por exemplo, a leitura de documentos) usam `eu-west-1` (Irlanda), que também está na UE.
- Contentores em ECS Fargate, base de dados em RDS, app em S3 + CloudFront.
- Toda a infraestrutura em Terraform, com estado remoto em S3 e bloqueio em DynamoDB.

## Alternativas

- **Azure ou Google Cloud:** equivalentes para este caso. A AWS foi escolhida pelos serviços já previstos (Cognito, Textract, SES) e por haver região na Península Ibérica.
- **Um servidor alugado (VPS) com Docker Compose:** muito mais barato no início, mas cópias de segurança, alta disponibilidade e segurança ficam todas por nossa conta. É uma boa opção para um piloto com uma ou duas entidades; o mesmo `compose.yaml` do ambiente local serve de base.
- **Kubernetes (EKS):** mais flexível, mas mais caro e mais trabalho do que o ECS para três contentores.
- **CloudFormation ou CDK em vez de Terraform:** o Terraform também gere o DNS, o GitHub e o Sentry, e é mais conhecido no mercado.

## Consequências

- Custo mensal na ordem dos 300 € para testes e produção (ver [08-operacao](../08-operacao.md)).
- Mudar de fornecedor de cloud obriga a reescrever os módulos de Terraform, mas não a aplicação, que corre em contentores normais.
