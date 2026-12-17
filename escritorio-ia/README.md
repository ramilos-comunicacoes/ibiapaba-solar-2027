# Escritório de IA da Ibiapaba Solar (OpenBot)

Seis agentes que trabalham junto com a equipe, usando o sistema de gestão como lugar único de registro.

| Agente | Cuida de | Rotinas automáticas (horário de Fortaleza) |
|---|---|---|
| **Técnico Ibiapaba** (principal) | geração e rendimento das usinas, manutenção, ocupação e rateio, dicas técnicas; coordena o escritório | checagem das usinas (seg a sáb 7h30), reunião da semana (seg 8h), relatório técnico (dia 5) |
| **Administrativo Ibiapaba** | adesões, documentos, assembleias e atas, Enel, prazos, cartório | prazos e documentos (seg e qui 9h) |
| **Financeiro Ibiapaba** | contribuições mensais, atrasos, fechamento, prestação de contas | cobranças em atraso (dias úteis 9h), fechamento do mês (dia 3) |
| **Comercial Ibiapaba** | prospecção no Instagram, conversas, simulações, CRM, follow-up | retornos do dia (dias úteis 9h30), prospecção (dias úteis 14h), relatório do funil (sex 17h) |
| **Marketing Ibiapaba** | ideias, roteiros, reels, motion, carrosséis, legendas, calendário e agendamento | planejamento da semana (seg 8h30), posts de hoje (diário 10h), ideias do mês (dia 25) |
| **Desenvolvedor Ibiapaba** | site, sistema, testes, publicação, verificação diária | saúde do site e do sistema (diário 7h), pedidos de melhoria (ter 9h) |

As rotinas podem ser ligadas, desligadas ou mudadas de horário no próprio OpenBot.

## O que eles podem e não podem fazer

- Leem e registram no sistema com **uma chave própria por agente**: tudo aparece no histórico com o nome do agente.
- O Desenvolvedor só **lê** o sistema; os demais podem cadastrar e atualizar, mas não excluir associados nem mexer em configurações.
- Nenhum agente digita senha, movimenta dinheiro ou publica/envia em nome da associação sem a aprovação combinada.
- Primeiras mensagens de prospecção e posts passam pela aprovação de uma pessoa.

## Arquivos

- `agentes.py`: perfil, memórias e rotinas de cada agente.
- `habilidades/`: o conhecimento de cada área (`SKILL.md`). `sistema-ibiapaba/ibi.mjs` é o acesso à API.
- `gerar_importacao.py`: gera o arquivo que o OpenBot importa.

## Instalar ou atualizar no OpenBot

1. Gere o arquivo: `python escritorio-ia/gerar_importacao.py` (sai em `Downloads/openbot-escritorio-ibiapaba-AAAA-MM-DD.zip`).
2. No OpenBot: **Server settings → Import → Hermes Agent** e escolha o arquivo.
3. No sistema (como administrador): **Configurações → Integrações e IA → Criar chaves do escritório** e salve o `agentes.json` em `C:\Users\<você>\.ibiapaba\agentes.json`.
4. Converse com cada agente: "Leia suas habilidades e confira se consegue acessar o sistema."

As chaves **nunca** vão para o GitHub. Se uma chave vazar, crie as chaves de novo no sistema: as antigas param de funcionar na hora.
