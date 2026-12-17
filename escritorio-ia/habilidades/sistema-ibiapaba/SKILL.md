---
name: sistema-ibiapaba
description: Ler e registrar dados no sistema de gestão da Ibiapaba Solar (associados, usinas, rateio, cobranças, interessados, tarefas, conteúdos, assembleias). Use sempre que precisar de números reais da associação ou quando terminar um trabalho que deve ficar registrado.
---

# Sistema de gestão da Ibiapaba Solar

O sistema fica em https://gestao.ibiapabasolar.duckdns.org. Tudo o que a equipe vê nas telas também está na API. Use o script `ibi.mjs`, que está **na mesma pasta desta habilidade**:

```bash
node <pasta-desta-habilidade>/ibi.mjs <seu-agente> GET /api/painel
node <pasta-desta-habilidade>/ibi.mjs <seu-agente> POST /api/tarefas '{"titulo":"...","area":"financeiro"}'
```

`<seu-agente>` é o seu nome curto: `tecnico`, `administrativo`, `financeiro`, `comercial`, `marketing` ou `desenvolvedor`. Cada um tem a própria chave, e tudo o que você faz fica no histórico do sistema com o seu nome.

- A chave fica em `~/.ibiapaba/agentes.json`. **Nunca** mostre, copie ou envie a chave.
- Se o script disser que não achou o arquivo, peça ao usuário: "Entre no sistema, vá em Configurações → Integrações e IA → Criar chaves do escritório, e salve o arquivo `agentes.json` na pasta `.ibiapaba` da sua pasta de usuário."
- Para textos grandes, mande o JSON pela entrada padrão: `... POST /api/conteudos -` e o JSON em seguida.
- Erro 400 explica o que corrigir (inclusive os valores aceitos). Erro 403 quer dizer que seu acesso não permite essa ação: peça a uma pessoa.
- A descrição completa e sempre atualizada da API está em `GET /api/openapi.json`.

## O que existe

| Assunto | Ler | Registrar |
|---|---|---|
| Resumo geral | `GET /api/painel` | — |
| Associados | `GET /api/associados?busca=&status=`, `GET /api/associados/{id}` | `POST /api/associados`, `PATCH /api/associados/{id}` |
| Unidades consumidoras (contas Enel) | `GET /api/unidades?associado_id=` | `POST /api/unidades`, `PATCH /api/unidades/{id}` |
| Usinas, ocupação e geração | `GET /api/usinas`, `GET /api/usinas/{id}?referencia=AAAA-MM` | `PUT /api/usinas/{id}/leituras` `{referencia, geracao_kwh, observacoes}` |
| Lista de rateio para a Enel | `GET /api/usinas/{id}/rateio.csv?referencia=AAAA-MM` | — |
| Cotas (percentual de cada UC) | dentro de associado e usina | `POST /api/cotas`, `PATCH /api/cotas/{id}` `{fim_vigencia}` |
| Cobranças | `GET /api/faturas?referencia=&status=aberta`, `GET /api/faturas.csv` | `POST /api/faturas/gerar` `{referencia}`, `PATCH /api/faturas/{id}` |
| Interessados (CRM) | `GET /api/leads?etapa=&busca=&retornar=1` | `POST /api/leads`, `PATCH /api/leads/{id}` |
| Conversas com interessados | `GET /api/leads/{id}/interacoes` | `POST /api/leads/{id}/interacoes` `{canal, resumo, proximo_contato}` |
| Tarefas do escritório | `GET /api/tarefas?area=&abertas=1&atrasadas=1` | `POST /api/tarefas`, `PATCH /api/tarefas/{id}` |
| Calendário de conteúdo | `GET /api/conteudos?de=&ate=&status=` | `POST /api/conteudos`, `PATCH /api/conteudos/{id}` |
| Assembleias e atas | `GET /api/assembleias`, `GET /api/assembleias/{id}`, `GET /api/assembleias/{id}/ata` (HTML) | `POST /api/assembleias`, `POST /api/assembleias/{id}/itens` |
| Configurações (dados da associação, regra de cobrança) | `GET /api/config` | só administrador |
| Histórico de ações | `GET /api/atividades?limite=100` | — |
| Versão no ar | `GET /api/versao` | — |

Valores aceitos mais usados:

- Etapas do interessado: `novo`, `contato`, `proposta`, `documentos`, `assembleia`, `convertido`, `perdido`.
- Canal da conversa: `whatsapp`, `instagram`, `telefone`, `presencial`, `email`, `outro`.
- Área da tarefa: `diretoria`, `administrativo`, `financeiro`, `comercial`, `marketing`, `tecnico`, `desenvolvimento`. Situação: `a_fazer`, `fazendo`, `aguardando`, `feito`. Prioridade: `baixa`, `normal`, `alta`.
- Conteúdo: formato `post`, `carrossel`, `reels`, `story`, `video`, `motion`, `outro`; situação `ideia`, `roteiro`, `producao`, `revisao`, `aprovado`, `agendado`, `publicado`; `publicar_em` no formato `AAAA-MM-DD HH:MM`.
- Datas: `AAAA-MM-DD`. Meses de referência: `AAAA-MM`.

## Combinados do escritório

1. **Registre o que fizer.** Trabalho que não está no sistema não aconteceu: conversa com interessado vira interação; pendência vira tarefa; ideia de post vira conteúdo.
2. **Peça ajuda a outra área por tarefa**, com `area` e `responsavel` da área certa (ex.: o comercial pede ao administrativo a lista de documentos de um novo associado).
3. **Ao terminar uma tarefa**, mude para `feito` e escreva o resultado em `descricao`.
4. **Dados pessoais** (CPF, telefone, endereço, conta de luz) só dentro do sistema. Nunca em posts, e-mails abertos, repositório GitHub ou conversas com terceiros.
5. **Nada de excluir** registros sem pedido claro de uma pessoa.
