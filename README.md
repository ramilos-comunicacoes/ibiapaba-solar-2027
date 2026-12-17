# Ibiapaba Solar

Site público e sistema interno de gestão da **Associação Ibiapaba Solar** (CNPJ 67.697.249/0001-79), Tianguá/CE.

| Pasta | O que é |
|---|---|
| `site/` | Site público (HTML, CSS e JS estáticos, mapa 3D da Serra e simulador de economia) |
| `sistema/` | Sistema interno: associados, usinas, rateio, cobranças, funil comercial, assembleias e atas |
| `deploy/` | Arquivos para colocar tudo na VPS com HTTPS |
| `escritorio-ia/` | Os 6 agentes do escritório de IA no OpenBot (técnico, administrativo, financeiro, comercial, marketing e desenvolvedor) |

---

## Sistema de gestão

### O que ele faz

- **Painel**: associados ativos, ocupação das usinas, cobrado × recebido por mês, atrasos, funil e últimas ações.
- **Associados**: cadastro de pessoa física ou jurídica, unidades consumidoras (contas da Enel), cotas e histórico de cobranças, com atalho para o WhatsApp.
- **Usinas e rateio**: potência, geração mensal, quanto de cada usina já foi destinado e a **lista de rateio** do mês em planilha, pronta para enviar à distribuidora. O sistema nunca deixa uma usina passar de 100% e avisa quando um titular passa do limite de concentração.
- **Cobranças**: gera a contribuição do mês de cada UC a partir da geração e do percentual dela, dá baixa no pagamento, monta a mensagem de cobrança no WhatsApp e exporta a planilha.
- **Funil comercial**: quadro com os interessados (do site, do WhatsApp e de indicações). Basta arrastar o cartão de uma etapa para outra; quando fecha, um clique transforma o interessado em associado.
- **Assembleias e atas**: inclui os associados a admitir e o percentual de cada um e gera a **ata no modelo da associação**, com os percentuais por extenso e o demonstrativo das usinas. Quando a assembleia é registrada como realizada, os associados ficam ativos e as cotas entram no rateio a partir do mês seguinte.
- **Escritório e tarefas**: quadro com as tarefas de cada área, da equipe e dos agentes de IA, com prazo e prioridade.
- **Conteúdo e posts**: calendário de marketing, da ideia ao post publicado, com roteiro, legenda e aprovação.
- **Configurações**: dados da associação e da diretoria, regras de cobrança, usuários com 3 níveis de acesso, chaves de API e histórico de tudo o que foi feito.

### Rodar no computador

Precisa do Node.js 22.13 ou mais novo, sem nenhuma outra instalação.

```powershell
cd sistema
node server.js
```

Abra http://localhost:3080. Na primeira vez, o sistema cria o administrador e grava o e-mail e a senha em `sistema/dados/PRIMEIRO_ACESSO.txt`. **Troque a senha no primeiro acesso** (Configurações → Minha senha) e depois apague esse arquivo. Em Configurações → Associação, preencha também os CPFs da diretoria, que saem nas atas (eles não ficam no código, porque o repositório é público).

Os dados ficam em `sistema/dados/ibiapaba.db` (SQLite). Essa pasta tem dados pessoais e **não vai para o Git**.

### Variáveis de ambiente

| Variável | Padrão | Para quê |
|---|---|---|
| `PORTA` | `3080` | Porta do servidor |
| `IBI_DADOS` | `sistema/dados` | Pasta do banco de dados |
| `IBI_ADMIN_EMAIL` | `admin@ibiapabasolar.com.br` | E-mail do primeiro administrador |
| `IBI_ADMIN_SENHA` | gerada | Senha do primeiro administrador |
| `IBI_HTTPS` | — | `1` quando estiver atrás de HTTPS (marca o cookie como seguro) |
| `IBI_ORIGENS_SITE` | site atual e localhost | Sites que podem enviar o formulário de interesse |

---

## Integração com o escritório de IA (OpenBot ou outro)

O sistema tem uma API completa, a mesma que as telas usam. Ela está descrita no padrão **OpenAPI** em `/api/openapi.json`, que os agentes de IA conseguem ler sozinhos.

1. Em **Configurações → Integrações e IA**, crie uma chave. Comece com **Somente leitura** e só aumente o acesso se o agente precisar cadastrar ou alterar dados.
2. O agente envia a chave em cada chamada:

```
Authorization: Bearer ibi_xxxxxxxx
```

Exemplos do que um agente pode fazer:

| Pedido | Chamada |
|---|---|
| Resumo do mês | `GET /api/painel` |
| Quem está com cobrança vencida | `GET /api/faturas?status=aberta` |
| Quanto ainda cabe na usina | `GET /api/usinas` (campo `ocupado`) |
| Registrar um interessado que chamou no WhatsApp | `POST /api/leads` |
| Lista de rateio para a Enel | `GET /api/usinas/{id}/rateio.csv?referencia=2027-01` |

Cada ação feita por uma chave fica registrada no histórico com o nome dela. Uma chave revogada deixa de funcionar na hora.

O formulário do site usa `POST /api/publico/interesse`, que não precisa de chave e tem limite de envios por IP.

---

## Colocar na VPS (Ubuntu com nginx)

A VPS já tem outros sites no nginx, então o sistema entra como mais um, sem mexer nos outros. Conecte por SSH e rode:

```bash
sudo git clone https://github.com/ramilos-comunicacoes/ibiapaba-solar-2027.git /opt/ibiapaba-solar
sudo bash /opt/ibiapaba-solar/deploy/instalar.sh
```

O script instala o Node 22, cria o serviço `ibiapaba-gestao`, adiciona os dois sites no nginx, pede o certificado HTTPS (o certbot pergunta um e-mail para avisos) e agenda o backup diário. No fim, ele mostra o login do primeiro acesso.

**Para definir o administrador principal** (e-mail e senha) e os CPFs da diretoria, rode na VPS:

```bash
sudo bash /opt/ibiapaba-solar/deploy/admin.sh
```

A senha é digitada sem aparecer na tela e nunca fica gravada no GitHub. O mesmo comando serve para recuperar o acesso se a senha for esquecida.

**Atualização automática:** a VPS confere o GitHub a cada 2 minutos. Quando há commit novo na `main`, ela baixa, reinstala e reinicia o sistema sozinha. Para conferir a versão no ar, abra https://gestao.ibiapabasolar.duckdns.org/api/versao. Para ver o histórico das atualizações:

```bash
journalctl -u ibiapaba-atualizar -n 50
```

A porta 3080 **não** deve ficar aberta para a internet: só o nginx fala com ela. Se a VPS não tiver nginx, use `deploy/Caddyfile` no lugar.

### Domínio grátis (DuckDNS)

1. Entre em https://www.duckdns.org com uma conta Google ou GitHub.
2. Escolha um nome, por exemplo `ibiapabasolar`, e coloque o IP da VPS.
3. Troque `SEU-NOME` por esse nome no `Caddyfile` e no `.service`.

Ficam assim:
- Site: `https://ibiapabasolar.duckdns.org`
- Sistema: `https://gestao.ibiapabasolar.duckdns.org`

Se o IP da VPS for fixo, não precisa de mais nada. Se puder mudar, use `deploy/duckdns-atualizar.sh` no cron.

Quando a associação registrar um domínio próprio (um `.com.br` custa cerca de R$ 40 por ano no registro.br), basta trocar os nomes no `Caddyfile` e recarregar o Caddy.

---

## Atenção jurídica

A Lei 14.300/2022 (art. 28) e a REN ANEEL 1.059/2023 permitem que associados dividam a energia de uma usina pela **lista de rateio**. Elas **não permitem vender créditos de energia**, nem cobrar aluguel em R$ por kWh. Por isso o sistema trata o assunto como **cotas de participação** com **contribuição associativa**.

O cálculo padrão (valor da energia recebida menos 20%) e o modo alternativo (valor fixo por ponto percentual) podem ser mudados em Configurações. **Valide a regra de cobrança com a assessoria jurídica da associação** e confira se ela está de acordo com o Estatuto antes de emitir as primeiras cobranças.
