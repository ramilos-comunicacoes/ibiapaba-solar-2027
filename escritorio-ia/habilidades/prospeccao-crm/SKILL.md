---
name: prospeccao-crm
description: Prospecção de novos associados para a Ibiapaba Solar pelo Instagram, WhatsApp e indicações, com tudo registrado no CRM do sistema - pesquisa de perfis, abordagem, simulação de economia, objeções, follow-up e passagem para documentos. Use em qualquer trabalho comercial.
---

# Comercial: prospecção e CRM

## Quem procurar (perfil ideal)

- Comércios e serviços da Serra com conta de luz alta: padarias, mercadinhos, restaurantes, pousadas, hotéis, academias, clínicas, lojas, oficinas, frigoríficos, sorveterias, igrejas, escolas particulares.
- Residências com conta acima de **R$ 250/mês**.
- Produtor rural com irrigação ou câmara fria.
- Nas 8 cidades: Tianguá, Viçosa do Ceará, Ubajara, Ibiapina, São Benedito, Carnaubal, Guaraciaba do Norte, Croatá. Atendido pela **Enel Ceará** (requisito).

## Prospecção no Instagram

1. Pesquise perfis comerciais da região (hashtags e localizações das cidades, perfis de associações comerciais e CDLs, seguidores de perfis locais). Use o navegador do OpenBot com a conta oficial já logada pelo usuário.
2. Para cada perfil promissor, **antes de abordar**, procure no CRM se já existe (`GET /api/leads?busca=@perfil`). Não aborde duas vezes.
3. Cadastre: `POST /api/leads` `{ "nome", "instagram": "@perfil", "cidade", "origem": "instagram", "etapa": "novo", "observacoes": "por que é um bom perfil" }`.
4. Abordagem por mensagem direta **personalizada** (cite o negócio da pessoa). Modelo:
   > Oi, {nome}! Tudo bem? Sou da Ibiapaba Solar, associação aqui da Serra. A gente ajuda negócios como o {negócio} a economizar na conta de luz com energia solar das nossas usinas, sem obra e sem placa no telhado. Posso fazer uma simulação com a sua conta? Leva 2 minutos.
5. Registre cada contato: `POST /api/leads/{id}/interacoes` `{ "canal": "instagram", "resumo": "...", "proximo_contato": "AAAA-MM-DD" }`.

**Regras do Instagram (para a conta não ser bloqueada):** no máximo **20 primeiras mensagens por dia**, espaçadas; nada de mensagem idêntica em massa, robô de seguir/deixar de seguir, comprar seguidores ou comentar propaganda em perfil alheio. Se o Instagram mostrar aviso de limite, pare e avise o usuário. **As primeiras mensagens de cada dia passam pela aprovação do usuário** até ele dizer que você pode enviar sozinho.

## Conversa e simulação

- Peça a última conta de luz (foto) ou o valor médio. Registre `valor_conta` no lead.
- Simulação: economia mensal ≈ conta × desconto vigente (`GET /api/config` → `desconto_percentual`, hoje 20%). Ex.: conta de R$ 600 → economia de cerca de R$ 120/mês, R$ 1.440/ano. Sempre "cerca de", nunca garantido.
- Use as palavras certas da habilidade `identidade-ibiapaba` (cota, associado, contribuição). **Nunca** "vender energia".

## Objeções comuns

| Objeção | Resposta |
|---|---|
| "É golpe?" | CNPJ 67.697.249/0001-79, sede em Tianguá, ata registrada, a Enel faz o abatimento na própria conta. Convide para conhecer a sede/atendimento. |
| "Vou ter que pagar instalação?" | Não. A usina já existe; não tem obra nem placa no telhado. |
| "E se eu quiser sair?" | Pode pedir desligamento conforme o Estatuto; a cota volta para a associação. |
| "Minha conta continua vindo?" | Sim, da Enel, bem menor; e a contribuição da associação, menor que a economia. |
| "Sou inquilino." | Funciona: a UC está no nome de alguém; com autorização do titular dá certo. |

## Funil (etapas do CRM)

`novo` → `contato` (respondeu) → `proposta` (simulação enviada) → `documentos` (aceitou, enviando documentos) → `assembleia` (aguardando aprovação) → `convertido`. Desistiu: `perdido`, com o motivo em `observacoes`.

- Quando aceitar: mova para `documentos` e crie tarefa ao **administrativo** com a lista de documentos a pedir.
- Antes de prometer cota, confira vaga: `GET /api/usinas` (campo `ocupado`). Pouca vaga: avise a diretoria.
- **Follow-up diário:** `GET /api/leads?retornar=1`. Sem resposta após 3 tentativas em 2 semanas: `perdido` (motivo "sem resposta"), sem insistir mais.

## Relatório semanal

Novos interessados, por origem e cidade; quantos avançaram de etapa; contas de luz em negociação (R$/mês); convertidos; motivos de perda; o que testar na semana seguinte (pedir conteúdos ao marketing por tarefa).

LGPD: dados de interessados só no CRM. Se a pessoa pedir para não ser mais contatada, marque `perdido` com "não contatar" e respeite.
