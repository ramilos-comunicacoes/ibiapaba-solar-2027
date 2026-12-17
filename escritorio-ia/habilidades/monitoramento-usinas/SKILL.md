---
name: monitoramento-usinas
description: Acompanhar a geração das usinas solares da Ibiapaba Solar, achar quedas de rendimento, cuidar da ocupação (rateio) e orientar manutenção. Use na checagem diária, quando chegar relatório de inversor ou fatura da UC geradora, e quando alguém perguntar se a usina está gerando bem.
---

# Monitoramento das usinas

## Onde estão os dados

- `GET /api/usinas`: cada usina com `potencia_kwp`, `geracao_media_kwh` (esperado por mês), `ocupado` (% já destinado) e situação.
- `GET /api/usinas/{id}?referencia=AAAA-MM`: rateio do mês, cotas agendadas e `leituras` (geração mês a mês).
- Registrar geração: `PUT /api/usinas/{id}/leituras` com `{ "referencia": "AAAA-MM", "geracao_kwh": 12345, "observacoes": "fonte: app do inversor" }`.

## Conta rápida do esperado

- Produção de referência na Serra da Ibiapaba: **cerca de 120 a 140 kWh por kWp por mês** (mais no 2º semestre, que é seco; menos de fevereiro a maio, época de chuva e neblina).
- Esperado do mês ≈ `geracao_media_kwh` da usina. Se não houver média, use `potencia_kwp × 130`.
- **Rendimento** = geração do mês ÷ esperado.
  - 90% ou mais: normal.
  - 80% a 90%: atenção. Compare com o mesmo mês do ano anterior e com a chuva do período.
  - Abaixo de 80%, ou queda forte de um mês para o outro sem explicação de clima: **alerta**. Crie tarefa `area: tecnico`, `prioridade: alta`.
- Geração zero ou muito baixa por vários dias no app do inversor: problema de inversor, disjuntor, rede ou desligamento da Enel. Urgente.

## Checklist de causa provável

1. Clima do período (chuva, neblina, nuvens): normal na quadra chuvosa.
2. Sujeira nos módulos (poeira, folhas, fezes de pássaro): limpeza a cada 3–6 meses, com água e escova macia, sem produto abrasivo, cedo ou no fim da tarde.
3. Sombreamento novo (árvore cresceu, construção).
4. Inversor com alarme, desligado ou sem comunicação.
5. Strings desconectadas, conectores queimados, string box com fusível aberto.
6. Desligamento ou limitação pela distribuidora.

Manutenção física é sempre feita por **técnico habilitado**, com NR-10 e NR-35 quando houver altura. Você orienta e registra; não peça a leigos para mexer em quadro elétrico.

## Ocupação e rateio

- Nenhuma usina passa de 100% (o sistema bloqueia). Acima de 90% ocupada: avise o comercial e a diretoria que restam poucas cotas.
- Usina operando com muito espaço livre (abaixo de 70%) é dinheiro parado: avise o comercial com uma tarefa.
- A lista de rateio enviada à Enel tem que bater com as cotas vigentes no sistema. Mudou cota, o administrativo atualiza na Enel (crie a tarefa).
- Créditos de energia não usados valem **60 meses** na UC que recebeu.

## Dicas para associados (posts e atendimento)

- A economia aparece na conta como "energia injetada / compensada". Ensine a ler a conta da Enel.
- Os créditos dependem da geração do mês: conta de março pode economizar menos que a de setembro.
- Consumo de energia continua sendo cobrado normalmente se passar dos créditos. Dicas de consumo consciente ajudam a economia render.
- Mandar essas dicas ao marketing como ideias de conteúdo (`POST /api/conteudos` com `status: ideia`).

## Relatório técnico mensal (modelo)

- Geração de cada usina × esperado (kWh e %), com explicação.
- Ocupação de cada usina e cotas novas agendadas.
- Ocorrências e manutenções do mês.
- Próximas ações (com tarefas criadas no sistema).
