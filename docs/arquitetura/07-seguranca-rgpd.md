# 7. Segurança e RGPD

## Contas e permissões

- Três perfis, como no mockup: caçador, entidade (só as suas zonas) e administração. As permissões verificam-se na API, nunca só na app.
- A entidade pode ter vários utilizadores (gestor, guarda), cada um com o seu acesso (UC-R04).
- Autenticação em dois passos obrigatória para a entidade e a administração.
- Sessões curtas na administração (30 minutos sem atividade).

## Dados pessoais

| Dados | Quem vê |
|---|---|
| Documentos do caçador | O próprio; a entidade das jornadas em que está inscrito, até ao fim da jornada; a administração |
| Localização exata da zona (perímetro e ponto de encontro) | Só caçadores com reserva confirmada nessa zona, a entidade e a administração |
| Telemóvel e contactos | O telemóvel do caçador não é mostrado a outros caçadores. Da agenda só se usam os números, com hash, e só para encontrar quem já tem conta |
| Local da declaração de abates | A entidade e a administração; nas estatísticas só aparece agregado |

## Medidas

- Cifra em trânsito (TLS 1.2 ou superior) e em repouso (RDS e S3 com KMS).
- Documentos no S3 privado; cada visualização usa um URL assinado de 5 minutos e fica registada na auditoria.
- WAF à frente da API, com limite de pedidos por IP e regras geridas da AWS.
- Limite de tentativas no login, no envio de SMS e na sincronização de contactos.
- Webhooks de pagamento com assinatura verificada e lista de IPs do prestador.
- Cabeçalhos de segurança na app (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`), já presentes na configuração do nginx do mockup.
- Teste de intrusão por uma empresa externa antes do lançamento e depois uma vez por ano.

## RGPD

- **Base legal:** execução do contrato (reservas, pagamentos), obrigação legal (faturação, conservação fiscal) e consentimento (sincronização de contactos, avisos de marketing).
- **Avaliação de impacto (AIPD)** antes do lançamento, por causa dos documentos de identificação e da localização.
- **Subcontratantes** com contrato e dados na UE: AWS, prestador de pagamentos, faturação, SMS.
- **Direitos dos titulares** na própria app: exportar os dados (JSON e PDF) e apagar a conta (UC-R05).
- **Registo das atividades de tratamento** mantido pela administração.
- **Violação de dados:** plano de resposta com aviso à CNPD em 72 horas.
