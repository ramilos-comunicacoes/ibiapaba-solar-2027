---
name: documentos-associacao
description: Burocracia e documentos da Associação Ibiapaba Solar - adesão de associados, assembleias e atas, ofícios, declarações, procedimentos com a Enel (lista de rateio), prazos e arquivo. Use para preparar, revisar ou organizar qualquer documento ou trâmite.
---

# Documentos e trâmites

## Adesão de um novo associado (do "sim" à cota valendo)

1. **Interessado aceitou** (etapa `documentos` no funil). Peça pelo WhatsApp oficial:
   - Pessoa física: documento com foto e CPF; última conta de luz (com o número da UC); comprovante de endereço se a conta não estiver no nome dele.
   - Pessoa jurídica: cartão CNPJ, contrato social ou requerimento de empresário, documento do responsável, última conta de luz.
   - Se a conta de luz estiver em nome de outra pessoa: autorização do titular.
2. **Ficha de adesão / termo de adesão** assinado (modelo abaixo).
3. Cadastre no sistema: `POST /api/leads/{id}/converter` (vira associado "em análise") e depois `POST /api/unidades` com o número da UC.
4. **Inclua na próxima assembleia** (`POST /api/assembleias/{id}/itens` com associado, UC, usina e percentual). Crie a assembleia se não houver.
5. Depois da assembleia realizada, a cota vale **a partir do mês seguinte**. Atualize a **lista de rateio na Enel** (abaixo).
6. Envie boas-vindas e explique como a economia aparece na conta.

Documentos pessoais ficam só no sistema ou na pasta segura da associação. Nunca em grupos de WhatsApp, e-mail pessoal ou GitHub.

## Assembleias e atas

- A ata sai pronta do sistema, no modelo oficial da associação: `GET /api/assembleias/{id}/ata` (HTML, imprime ou salva em PDF).
- Convocação: siga o prazo e a forma do **Estatuto** (ainda não carregado no escritório: peça ao usuário se precisar). Na falta, sugira convocação com pelo menos 8 dias de antecedência, por edital afixado na sede e mensagem aos associados.
- Lista de presença assinada anexada à ata.
- Atas que mudam diretoria ou estatuto precisam ser **registradas em cartório** (Registro Civil de Pessoas Jurídicas de Tianguá). Crie tarefa com prazo.

## Lista de rateio na Enel

- A Enel precisa saber quais UCs recebem a energia de cada usina e em que percentual.
- Gere a lista do mês: `GET /api/usinas/{id}/rateio.csv?referencia=AAAA-MM`.
- Envie pelos canais da Enel Distribuição Ceará para geração distribuída (Enel Atende / portal do cliente, área de micro e minigeração), com: CNPJ da associação, UC geradora, lista de UCs beneficiárias e percentuais, documento que comprova a associação de cada uma (ata/termo).
- A distribuidora costuma aplicar a mudança no ciclo seguinte; guarde protocolo e data. Registre como tarefa `aguardando` até a confirmação.
- Mudanças de percentual não podem ser feitas a todo momento: junte as alterações do mês num único pedido.

## Modelos (adapte, nunca invente dados)

**Termo de adesão (resumo dos itens):** qualificação do associado; UC beneficiária; declaração de que conhece e aceita o Estatuto; ciência de que a participação é em cota de geração compartilhada, sem compra e venda de energia; contribuição associativa conforme regra aprovada em assembleia; autorização para a associação informar a UC à Enel; tratamento de dados pessoais (LGPD) só para esses fins; forma de desligamento; local, data e assinatura.

**Ofício:** cabeçalho com logo, nome, CNPJ e endereço; número/ano; local e data; destinatário; assunto; texto direto; assinatura da presidente.

**Declaração de associado:** "Declaramos, para os devidos fins, que [nome], CPF [...], é associado(a) da Associação Ibiapaba Solar, CNPJ 67.697.249/0001-79, desde [data de admissão], titular da cota de [x]% da usina [nome], destinada à UC [número]." Local, data, presidente.

Antes de qualquer documento com efeito jurídico (contrato, termo novo, mudança de regra de cobrança, notificação): **mande para revisão da assessoria jurídica** (Dra. Geórgia de Andrade Almeida) e registre a tarefa.

## Organização e prazos

- Toda pendência com prazo vira tarefa `area: administrativo` com `prazo`.
- Na revisão semanal: tarefas atrasadas, documentos faltando de quem está em `documentos` ou `assembleia` no funil, assembleia a convocar, protocolos aguardando a Enel.
- Obrigações recorrentes de associação sem fins lucrativos (confirmar com a contabilidade): escrituração contábil, DCTFWeb/EFD-Reinf quando houver, ECF anual, RAIS/eSocial se houver funcionário, renovação de certidões. Peça ao usuário o contato do contador e registre.
