# Jornada: plataforma de reservas de caçadas (mockup)

Protótipo funcional de uma plataforma de reservas para zonas de caça municipais e turísticas em Portugal. Foi construído para validar requisitos com caçadores e entidades gestoras antes de desenvolver o produto real.

O protótipo cobre três perfis:

- **Caçador:** pesquisa de jornadas, reserva e pagamento, documentos, registo de abates no terreno (com funcionamento sem rede).
- **Entidade gestora:** gestão de zonas e jornadas, sorteios, validação no terreno, relatórios financeiros.
- **Administração:** aprovação de entidades e zonas, reclamações e sugestões.

Corre inteiramente no navegador, com dados fictícios. Os pagamentos e a leitura de documentos são simulados. O mapa das zonas de caça usa o serviço público de dados geográficos do ICNF.

## Tecnologias

React 18, TypeScript, Vite, Zustand, Tailwind CSS, Leaflet, Vitest, Docker (nginx) e GitHub Actions.

## Executar

Requer Node.js 18 ou superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes das regras de negócio
npm run build      # verificação de tipos e build de produção
docker compose up --build   # imagem de produção em http://localhost:8080
```

O ecrã inicial permite escolher um utilizador de demonstração. O [guia de demonstração](docs/DEMONSTRACAO.md) descreve os utilizadores, o menu de simulação (relógio, rede, pagamentos) e nove cenários de teste.

## Arquitetura do código

As regras de negócio estão isoladas em `src/domain` e não dependem da interface, o que permite testá-las de forma independente.

```
src/domain/   regras de negócio puras, com testes unitários
  pricing.ts    comissões, liquidações e revenda
  lottery.ts    sorteio reprodutível com semente e grupos de prioridade
  holds.ts      prazos de retenção de pagamentos
  harvest.ts    validação das declarações de abates
  engine.ts     transições de estado (reservas, pagamentos, histórico)
src/store/    estado da aplicação (Zustand, persistido em localStorage)
src/hunter/   aplicação do caçador (layout móvel)
src/entity/   portal da entidade gestora
src/admin/    backoffice de administração
src/ui/       componentes partilhados, mapa e integração com o ICNF
```

A pipeline de CI verifica tipos, corre os testes, gera o build, os diagramas PlantUML e a imagem Docker.

## Documentação

| Documento | Conteúdo |
|---|---|
| [Requisitos](docs/REQUIREMENTS.md) | Especificação funcional |
| [Decisões](docs/DECISIONS.md) | Decisões tomadas durante a construção |
| [Casos de uso](docs/casos-de-uso/) | Diagramas UML por ator |
| [Arquitetura](docs/arquitetura/) | Proposta para o produto real: AWS, Terraform, CI/CD, segurança e RGPD, com ADRs |
| [Guião de teste](docs/GUIAO_TESTE.md) | Sessões de teste com utilizadores |

## Limitações

Autenticação, pagamentos, reembolsos e leitura de documentos são simulados. Não há backend nem controlo de concorrência. A acessibilidade segue as práticas WCAG 2.2 AA, mas não foi auditada.

## Créditos

Ícones de animais de [game-icons.net](https://game-icons.net) (CC BY 3.0), através de `react-icons`.
