// Senhas, sessões e chaves de API.
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { db, DATA_DIR } = require('./db');

const SESSAO_HORAS = 12;

function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function confereSenha(senha, guardado) {
  const [alg, salt, hash] = String(guardado).split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const calc = crypto.scryptSync(senha, salt, 64);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado);
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function criarSessao(usuarioId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expira = new Date(Date.now() + SESSAO_HORAS * 3600e3).toISOString();
  db.prepare('INSERT INTO sessoes (token, usuario_id, expira_em) VALUES (?, ?, ?)').run(sha256(token), usuarioId, expira);
  db.prepare('DELETE FROM sessoes WHERE expira_em < ?').run(new Date().toISOString());
  return token;
}

function encerrarSessao(token) {
  if (token) db.prepare('DELETE FROM sessoes WHERE token = ?').run(sha256(token));
}

function criarChaveApi(nome, papel) {
  const segredo = 'ibi_' + crypto.randomBytes(24).toString('base64url');
  const info = db.prepare('INSERT INTO api_chaves (nome, prefixo, hash, papel) VALUES (?, ?, ?, ?)')
    .run(nome, segredo.slice(0, 10), sha256(segredo), papel);
  return { id: Number(info.lastInsertRowid), chave: segredo };
}

function lerCookie(req, nome) {
  const c = req.headers.cookie || '';
  for (const parte of c.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nome) return decodeURIComponent(v.join('='));
  }
  return null;
}

// Devolve quem está fazendo a requisição, ou null.
function autenticar(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const chave = auth.slice(7).trim();
    const row = db.prepare('SELECT * FROM api_chaves WHERE hash = ? AND ativo = 1').get(sha256(chave));
    if (!row) return null;
    db.prepare("UPDATE api_chaves SET ultimo_uso = datetime('now','localtime') WHERE id = ?").run(row.id);
    return { tipo: 'api', id: row.id, nome: `API: ${row.nome}`, papel: row.papel };
  }
  const token = lerCookie(req, 'ibi_sessao');
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.id, u.nome, u.email, u.papel FROM sessoes s
    JOIN usuarios u ON u.id = s.usuario_id
    WHERE s.token = ? AND s.expira_em > ? AND u.ativo = 1`).get(sha256(token), new Date().toISOString());
  return row ? { tipo: 'usuario', ...row } : null;
}

// Cria o primeiro administrador na primeira execução.
function garantirAdmin() {
  const total = db.prepare('SELECT COUNT(*) n FROM usuarios').get().n;
  if (total > 0) return;
  const email = process.env.IBI_ADMIN_EMAIL || 'admin@ibiapabasolar.com.br';
  const senha = process.env.IBI_ADMIN_SENHA || crypto.randomBytes(9).toString('base64url');
  db.prepare('INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?)')
    .run('Administrador', email, hashSenha(senha), 'admin');
  const arq = path.join(DATA_DIR, 'PRIMEIRO_ACESSO.txt');
  fs.writeFileSync(arq,
    `Primeiro acesso ao Sistema Ibiapaba Solar\n\nE-mail: ${email}\nSenha: ${senha}\n\n` +
    'Troque a senha em Configurações > Usuários e apague este arquivo.\n');
  console.log(`\n  Administrador criado. Dados de acesso em: ${arq}\n`);
}

module.exports = { hashSenha, confereSenha, criarSessao, encerrarSessao, criarChaveApi, autenticar, garantirAdmin, lerCookie };
