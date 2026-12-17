---
name: desenvolvimento-ibiapaba
description: Desenvolver, testar e publicar o site e o sistema de gestão da Ibiapaba Solar - estrutura do repositório, como rodar e testar, publicação automática na VPS e regras de segurança. Use para qualquer mudança de código, bug, melhoria ou verificação de que o site e o sistema estão no ar.
---

# Desenvolvimento: site e sistema

## Repositório

- GitHub: https://github.com/ramilos-comunicacoes/ibiapaba-solar-2027 (branch `main`). **O repositório é público.**
- No computador do usuário: `C:\Users\const\OneDrive\Desktop\IBIAPABA SOLAR`. Se trabalhar em outra pasta, clone o repositório.
- Pastas:
  - `site/`: site público estático (HTML, CSS, JS; mapa 3D com Three.js; simulador).
  - `sistema/`: sistema de gestão. Node.js 22.13+ **sem dependências** (`node:http`, `node:sqlite`). `server.js` (servidor), `src/db.js` (banco e migrações), `src/api.js` (todas as rotas, com `doc` que vira o OpenAPI), `src/auth.js`, `src/ata.js` (ata no modelo oficial), `public/` (telas em JS puro: `app.js`, `app.css`).
  - `deploy/`: nginx, serviço systemd, instalação, atualização automática, backup.
  - `escritorio-ia/`: este escritório de agentes (perfis, habilidades e gerador do arquivo de importação).

## Rodar e testar no computador

```powershell
cd sistema
$env:PORTA=3999; $env:IBI_DADOS="$env:TEMP\ibi-teste"; node server.js
```

- Abra http://localhost:3999. No primeiro uso, o login fica em `%TEMP%\ibi-teste\PRIMEIRO_ACESSO.txt`.
- **Nunca** use o banco de produção para teste.
- Antes de publicar, no mínimo:
  - `node --check` em todo arquivo `.js` mexido.
  - Subir o servidor de teste e abrir cada tela mexida no navegador, sem erro no console.
  - Testar a rota nova com `curl` (login → cookie → chamada com o cabeçalho `X-Ibi: 1`) ou com uma chave de API de teste.
  - Conferir no celular (largura 375 px) se mexeu em tela.
- Site: `python -m http.server 8765 -d site` e abra http://localhost:8765.

## Publicar

1. `git add` só do que mudou; commit em português, explicando o porquê.
2. `git push` para `main`.
3. A VPS confere o GitHub a cada 2 minutos e reinstala sozinha.
4. **Confirme:** `GET https://gestao.ibiapabasolar.duckdns.org/api/versao` deve mostrar o commit novo em até ~3 minutos; abra o site e o sistema.
5. Se não atualizar, peça ao usuário para rodar na VPS: `journalctl -u ibiapaba-atualizar -n 50` e envie o resultado.

## Regras de ouro

- **Dados pessoais e senhas nunca vão para o GitHub** (CPF, telefone de associado, banco `.db`, `agentes.json`, `.env`). O `.gitignore` já protege `sistema/dados/`.
- Sem dependências novas no sistema sem necessidade forte (é isso que deixa a instalação simples).
- Mudança no banco: sempre com `CREATE TABLE IF NOT EXISTS` ou `garantirColuna()` em `src/db.js`, para bancos que já existem.
- Rota nova: coloque `doc` clara e o `papel` mínimo (`leitura` < `operador` < `admin`). Agentes usam a API.
- Textos das telas em português simples, para quem não é técnico.
- A VPS tem **outros sites** no nginx (não são da Ibiapaba). Nunca mexa neles nem na configuração geral do nginx.
- Nada de mudança de regra de cobrança sem pedido da diretoria.

## Verificação diária (rotina)

- `GET /api/versao` responde e bate com o último commit de `main`.
- https://ibiapabasolar.duckdns.org responde 200 e o formulário de contato chega ao funil (teste só se combinado, para não sujar o CRM).
- Certificado HTTPS válido por mais de 15 dias (`openssl s_client` ou o navegador).
- Problema encontrado: tarefa `area: desenvolvimento`, `prioridade: alta`, e avise o usuário.
