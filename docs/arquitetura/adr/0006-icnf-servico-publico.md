# 0006. Zonas de caça a partir do serviço público do ICNF, com cache

**Estado:** aceite (já usado no mockup)

## Contexto

As zonas de caça oficiais (ZCM, ZCT, ZCA, ZCN), com o número de processo e o perímetro, estão publicadas pelo ICNF num serviço ArcGIS (`sigservices.icnf.pt/server/rest/services/BDG/zonas_caca/MapServer`). O serviço aceita pedidos de qualquer browser e devolve imagens do mapa e dados em JSON e GeoJSON. O campo `num_def` é o número do processo da zona.

## Decisão

- Usar este serviço para três coisas: a camada "Zonas de caça (ICNF)" nos mapas, importar nome, tipo e perímetro ao criar uma zona, e comparar a zona com o registo oficial antes de a validar.
- Desenhar a camada com o estilo da app (limites em castanho) através do parâmetro `dynamicLayers`, em vez das cores do ICNF.
- No produto, passar os pedidos por um proxy nosso, com cache de 24 horas na CDN. Se o ICNF não responder, a app usa a última cópia.

## Alternativas

- **Descarregar o ficheiro completo das zonas uma vez por semana** para a nossa base de dados: mais rápido e sem dependência em tempo real, mas temos de detetar alterações e corremos o risco de ficar desatualizados. Fica como plano B se o serviço deixar de estar disponível.
- **Pedir à entidade que desenhe o perímetro:** é o que o mockup fazia antes. Dá trabalho e erros.

## Consequências

- O mockup já faz estes pedidos diretamente ao ICNF a partir do browser.
- É preciso confirmar com o ICNF as condições de uso do serviço num produto comercial e citar a fonte no mapa ("Zonas de caça © ICNF", já presente).
