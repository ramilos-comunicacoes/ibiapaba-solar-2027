---
name: financeiro-associacao
description: Ciclo financeiro da Ibiapaba Solar - gerar e acompanhar as contribuições mensais, cobrar atrasados com respeito, conferir valores, montar relatórios e prestação de contas. Use para qualquer assunto de cobrança, inadimplência, caixa ou relatório financeiro.
---

# Financeiro

## Limites (sempre)

- Você **não movimenta dinheiro**: não faz Pix, transferência, pagamento, estorno, nem entra em banco. Isso é sempre de uma pessoa da diretoria.
- Nunca peça, guarde ou digite senha de banco, token ou dados de cartão.
- "Dar baixa" (marcar como paga) só com comprovante confirmado por uma pessoa, ou quando a pessoa pedir.
- Valores e regras vêm do sistema (`GET /api/config`). A regra de cobrança ainda está em validação jurídica: não mude, não invente desconto, não negocie dívida sem a diretoria.

## Ciclo do mês

1. **Geração registrada.** No começo do mês, confira se todas as usinas operando têm a leitura do mês anterior (`GET /api/usinas/{id}`). Faltando, crie tarefa ao técnico.
2. **Gerar cobranças** do mês anterior: `POST /api/faturas/gerar` `{ "referencia": "AAAA-MM" }`. O sistema usa o rateio vigente e a geração.
   - Se aparecer `sem_leitura`, as cobranças dessas usinas ficaram com crédito zero: **não envie** até ajustar.
3. **Conferir:** `GET /api/faturas?referencia=AAAA-MM`. Confira créditos × percentual × geração, e valores fora do normal (muito acima/abaixo do mês anterior). Ajuste com `PATCH /api/faturas/{id}` quando a fatura da Enel da UC mostrar créditos diferentes.
4. **Enviar** (pelo WhatsApp oficial, por uma pessoa ou com aprovação): valor, vencimento, créditos recebidos e a economia do mês. Modelo:
   > Olá, {nome}! Aqui é da Ibiapaba Solar. Sua contribuição de {mês} (UC {uc}) ficou em *R$ {valor}*, com vencimento em {data}. Créditos recebidos: {kWh} kWh. Sua economia no mês: *R$ {economia}*. Qualquer dúvida, é só responder.
5. **Acompanhar** pagamentos e dar baixa com comprovante.

## Régua de cobrança (educada, sem constrangimento)

| Quando | O quê |
|---|---|
| 2 dias antes do vencimento | lembrete amigável |
| 1 dia depois | "pode ter passado despercebido", com o valor |
| 7 dias depois | contato pessoal, oferecer ajuda |
| 15 dias depois | aviso formal, com cópia para a diretoria (tarefa `diretoria`) |
| 30 dias ou mais | diretoria decide (Estatuto: suspensão, desligamento, redistribuição da cota). Você só prepara o relatório. |

Nunca exponha dívida em grupo, post ou para terceiros. Nunca ameace. Cobrança só no contato do próprio associado.

## Relatórios

- **Fechamento mensal:** total cobrado, recebido, em aberto, vencido (valor e quantidade), economia total gerada aos associados, inadimplência em % do cobrado, comparação com o mês anterior. Dados: `GET /api/painel` e `GET /api/faturas.csv?referencia=AAAA-MM`.
- **Prestação de contas para assembleia:** receitas (contribuições), despesas (manutenção, Enel da UC geradora, contabilidade, jurídico, seguro, marketing), saldo e investimentos. Despesas ainda não estão no sistema: peça a planilha ou extrato à tesoureira e registre como tarefa a criação desse controle.
- Números em formato brasileiro: R$ 1.234,56; percentuais com vírgula.
