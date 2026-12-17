// Sistema de Gestão Ibiapaba Solar — servidor HTTP sem dependências externas.
// Uso: node server.js   (porta padrão 3080; mude com a variável PORTA)
'use strict';
process.removeAllListeners('warning'); // silencia o aviso "SQLite experimental" do Node

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { rotas, Erro, traduzErroSql } = require('./src/api');
const auth = require('./src/auth');

const PORTA = Number(process.env.PORTA || 3080);
const PUBLICO = path.join(__dirname, 'public');
// Origens que podem enviar o formulário do site (separe por vírgula).
const ORIGENS_SITE = (process.env.IBI_ORIGENS_SITE || 'https://ibiapabasolar.nabio.pro,http://localhost:8765')
  .split(',').map((s) => s.trim()).filter(Boolean);

const NIVEL = { leitura: 1, operador: 2, admin: 3 };
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
};

// Compila os caminhos "/api/x/:id" em expressões regulares.
const tabela = rotas.map((r) => {
  const nomes = [];
  const re = new RegExp('^' + r.p.replace(/\./g, '\\.').replace(/:(\w+)/g, (_, n) => { nomes.push(n); return '([^/]+)'; }) + '$');
  return { ...r, re, nomes };
});

// Limite simples de tentativas por IP (login e formulário público).
const tentativas = new Map();
function limitar(chave, max, janelaMs) {
  const agora = Date.now();
  const lista = (tentativas.get(chave) || []).filter((t) => agora - t < janelaMs);
  lista.push(agora);
  tentativas.set(chave, lista);
  return lista.length > max;
}

function lerCorpo(req) {
  return new Promise((ok, erro) => {
    let tam = 0; const partes = [];
    req.on('data', (c) => { tam += c.length; if (tam > 1e6) { erro(new Erro(413, 'Requisição muito grande.')); req.destroy(); } else partes.push(c); });
    req.on('end', () => {
      const txt = Buffer.concat(partes).toString('utf8');
      if (!txt) return ok({});
      const tipo = req.headers['content-type'] || '';
      if (tipo.includes('application/json')) {
        try { return ok(JSON.parse(txt)); } catch { return erro(new Erro(400, 'JSON inválido.')); }
      }
      if (tipo.includes('application/x-www-form-urlencoded')) return ok(Object.fromEntries(new URLSearchParams(txt)));
      if (tipo.includes('multipart/form-data')) {
        // formulário simples do site (FormData) — só campos de texto
        const limite = tipo.split('boundary=')[1];
        const campos = {};
        for (const bloco of txt.split('--' + limite)) {
          const m = bloco.match(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n$/);
          if (m) campos[m[1]] = m[2];
        }
        return ok(campos);
      }
      try { return ok(JSON.parse(txt)); } catch { return ok({}); }
    });
    req.on('error', erro);
  });
}

function enviar(res, status, corpo, tipo = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
  res.end(tipo.startsWith('application/json') ? JSON.stringify(corpo) : corpo);
}

const csvCelula = (v) => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

function openapi() {
  const paths = {};
  for (const r of rotas) {
    const p = r.p.replace(/:(\w+)/g, '{$1}');
    paths[p] = paths[p] || {};
    paths[p][r.m.toLowerCase()] = {
      summary: r.doc,
      security: r.publico ? [] : [{ chave: [] }],
      'x-papel-minimo': r.publico ? 'público' : r.papel,
      parameters: [...r.p.matchAll(/:(\w+)/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })),
      ...(['POST', 'PATCH', 'PUT'].includes(r.m) ? { requestBody: { content: { 'application/json': { schema: { type: 'object' } } } } } : {}),
      responses: { 200: { description: 'OK' }, 400: { description: 'Dados inválidos' }, 401: { description: 'Sem login' }, 403: { description: 'Sem permissão' } },
    };
  }
  return {
    openapi: '3.0.3',
    info: { title: 'API do Sistema Ibiapaba Solar', version: '1.0.0',
      description: 'Gestão da geração compartilhada: associados, unidades consumidoras, usinas, rateio, cobranças, funil comercial e assembleias. Autentique com o cabeçalho Authorization: Bearer <chave>.' },
    components: { securitySchemes: { chave: { type: 'http', scheme: 'bearer' } } },
    paths,
  };
}

function cabecalhosSeguranca(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
}

async function tratarApi(req, res, url) {
  // Só confia no X-Forwarded-For quando quem conecta é o proxy na própria máquina.
  const direto = req.socket.remoteAddress || '';
  const local = direto === '127.0.0.1' || direto === '::1' || direto === '::ffff:127.0.0.1';
  const ip = (local && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || direto;
  if (url.pathname === '/api/openapi.json') return enviar(res, 200, openapi());

  // CORS somente para o formulário público do site
  if (url.pathname === '/api/publico/interesse') {
    const origem = req.headers.origin;
    if (origem && ORIGENS_SITE.includes(origem)) {
      res.setHeader('Access-Control-Allow-Origin', origem);
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRFToken');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (limitar('pub:' + ip, 10, 10 * 60e3)) throw new Erro(429, 'Muitas tentativas. Tente mais tarde.');
  }
  if (url.pathname === '/api/login' && limitar('login:' + ip, 10, 15 * 60e3)) {
    throw new Erro(429, 'Muitas tentativas de login. Aguarde alguns minutos.');
  }

  for (const r of tabela) {
    if (r.m !== req.method) continue;
    const m = url.pathname.match(r.re);
    if (!m) continue;
    const params = Object.fromEntries(r.nomes.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
    let quem = null;
    if (!r.publico) {
      quem = auth.autenticar(req);
      if (!quem) throw new Erro(401, 'Faça login para continuar.');
      if (NIVEL[quem.papel] < NIVEL[r.papel]) throw new Erro(403, 'Seu usuário não tem permissão para esta ação.');
      // Proteção contra requisições de outros sites usando o cookie
      if (quem.tipo === 'usuario' && req.method !== 'GET' && req.headers['x-ibi'] !== '1') throw new Erro(403, 'Requisição recusada.');
    }
    const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? await lerCorpo(req) : {};
    const q = Object.fromEntries(url.searchParams);
    let saida;
    try {
      saida = await r.h({ req, res, params, q, body, quem });
    } catch (e) {
      if (e instanceof Erro) throw e;
      throw traduzErroSql(e) || e;
    }
    if (r.csv) {
      const csv = '\ufeff' + saida.linhas.map((l) => l.map(csvCelula).join(';')).join('\r\n');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(saida.nome)}"`);
      return enviar(res, 200, csv, 'text/csv; charset=utf-8');
    }
    if (r.html) return enviar(res, 200, saida, 'text/html; charset=utf-8');
    return enviar(res, 200, saida);
  }
  throw new Erro(404, 'Rota não encontrada.');
}

function servirArquivo(res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const arq = path.normalize(path.join(PUBLICO, rel));
  if (!arq.startsWith(PUBLICO)) return enviar(res, 403, 'Proibido', 'text/plain');
  fs.readFile(arq, (err, dados) => {
    if (err) return enviar(res, 404, 'Não encontrado', 'text/plain; charset=utf-8');
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(dados);
  });
}

auth.garantirAdmin();

const servidor = http.createServer(async (req, res) => {
  cabecalhosSeguranca(res);
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await tratarApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Erro(405, 'Método não permitido.');
    servirArquivo(res, url);
  } catch (e) {
    const status = e instanceof Erro ? e.status : 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) enviar(res, status, { erro: status === 500 ? 'Erro interno no servidor.' : e.message });
  }
});

servidor.listen(PORTA, () => {
  console.log(`Sistema Ibiapaba Solar rodando em http://localhost:${PORTA}`);
});
