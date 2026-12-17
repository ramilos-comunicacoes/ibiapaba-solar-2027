#!/usr/bin/env node
/* Define o administrador principal (superadmin) e, se quiser, os CPFs da diretoria.
   Rode na VPS com:  sudo bash /opt/ibiapaba-solar/deploy/admin.sh
   A senha é digitada sem aparecer na tela e nunca fica gravada em arquivo. */
'use strict';
process.removeAllListeners('warning');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { db, DATA_DIR } = require('./src/db');
const auth = require('./src/auth');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let mudo = false;
const escrever = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => { if (!mudo) return escrever(s); if (s === '\r\n' || s === '\n') return; rl.output.write('*'); };
const linhas = [];
let esperando = null;
rl.on('line', (l) => { if (esperando) { const f = esperando; esperando = null; f(l); } else linhas.push(l); });

function perguntar(texto, { oculto = false } = {}) {
  process.stdout.write(texto);
  mudo = oculto;
  return new Promise((ok) => {
    const fim = (r) => { if (oculto) process.stdout.write('\n'); mudo = false; ok(r.trim()); };
    if (linhas.length) fim(linhas.shift()); else esperando = fim;
  });
}

(async () => {
  console.log('\n== Administrador principal da Ibiapaba Solar ==\n');
  const email = (await perguntar('E-mail de acesso: ')).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.log('E-mail inválido.'); process.exit(1); }
  const nome = (await perguntar('Nome (Enter para "Administrador"): ')) || 'Administrador';

  let senha;
  for (;;) {
    senha = await perguntar('Senha (mínimo 8 caracteres): ', { oculto: true });
    if (senha.length < 8) { console.log('Senha curta demais.'); continue; }
    const conf = await perguntar('Repita a senha: ', { oculto: true });
    if (conf === senha) break;
    console.log('As senhas não conferem. Tente de novo.');
  }

  const hash = auth.hashSenha(senha);
  const existente = db.prepare('SELECT id FROM usuarios WHERE email = ?').get(email);
  const padrao = db.prepare("SELECT id FROM usuarios WHERE email = 'admin@ibiapabasolar.com.br'").get();
  let id;
  if (existente) {
    id = existente.id;
    db.prepare("UPDATE usuarios SET nome = ?, senha_hash = ?, papel = 'admin', ativo = 1 WHERE id = ?").run(nome, hash, id);
  } else if (padrao) {
    // Reaproveita o administrador criado na instalação (mantém o histórico).
    id = padrao.id;
    db.prepare("UPDATE usuarios SET email = ?, nome = ?, senha_hash = ?, papel = 'admin', ativo = 1 WHERE id = ?").run(email, nome, hash, id);
  } else {
    id = db.prepare("INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, 'admin')").run(nome, email, hash).lastInsertRowid;
  }
  db.prepare('DELETE FROM sessoes WHERE usuario_id = ?').run(id);
  db.prepare("INSERT INTO atividades (autor, acao, detalhe, entidade, entidade_id) VALUES ('servidor', 'definiu o administrador principal', ?, 'usuarios', ?)").run(email, id);
  console.log(`\nPronto: ${email} é administrador.`);

  const primeiro = path.join(DATA_DIR, 'PRIMEIRO_ACESSO.txt');
  if (fs.existsSync(primeiro)) { fs.unlinkSync(primeiro); console.log('Arquivo da senha inicial apagado.'); }

  console.log('\n== CPFs da diretoria (saem nas atas). Enter deixa como está. ==\n');
  const cfg = Object.fromEntries(db.prepare('SELECT chave, valor FROM config').all().map((r) => [r.chave, r.valor]));
  for (const [chave, cargo] of [['presidente', 'Presidente'], ['vice', 'Vice-presidente'], ['tesoureira', 'Secretária/tesoureira']]) {
    const atual = cfg[`${chave}_cpf`];
    const v = await perguntar(`${cargo} (${cfg[`${chave}_nome`] || '—'})${atual ? ` [atual ${atual}]` : ''}: `);
    if (v) db.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor').run(`${chave}_cpf`, v);
  }
  console.log('\nTudo certo. Entre em https://gestao.ibiapabasolar.duckdns.org\n');
  rl.close();
})().catch((e) => { console.error('Erro:', e.message); process.exit(1); });
