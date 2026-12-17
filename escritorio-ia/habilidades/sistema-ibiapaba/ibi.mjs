#!/usr/bin/env node
// Acesso dos agentes do escritório de IA ao sistema de gestão da Ibiapaba Solar.
//
// Uso:
//   node ibi.mjs <agente> GET  /api/painel
//   node ibi.mjs <agente> POST /api/leads '{"nome":"Fulano","cidade":"Tianguá"}'
//   node ibi.mjs <agente> PATCH /api/tarefas/3 '{"status":"feito"}'
//   echo '{"titulo":"..."}' | node ibi.mjs <agente> POST /api/conteudos -
//   node ibi.mjs <agente> GET /api/faturas.csv?referencia=2027-01 > cobrancas.csv
//
// <agente>: tecnico | administrativo | financeiro | comercial | marketing | desenvolvedor
// As chaves ficam em ~/.ibiapaba/agentes.json (gerado em Configurações → Integrações e IA).
// Nunca mostre a chave em respostas, arquivos ou mensagens.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const AGENTES = ['tecnico', 'administrativo', 'financeiro', 'comercial', 'marketing', 'desenvolvedor'];
const [agente, metodoBruto, caminho, corpoArg] = process.argv.slice(2);
const sair = (msg, codigo = 1) => { process.stderr.write(msg + '\n'); process.exit(codigo); };

if (!AGENTES.includes(agente) || !metodoBruto || !caminho) {
  sair(`Uso: node ibi.mjs <${AGENTES.join('|')}> <GET|POST|PATCH|PUT|DELETE> /api/... [json|-]`, 2);
}
const metodo = metodoBruto.toUpperCase();
// No Git Bash do Windows, "/api/x" vira "C:/Program Files/Git/api/x". Recupera o caminho original.
const inicioApi = caminho.replace(/\\/g, '/').indexOf('/api/');
const rota = inicioApi >= 0 ? caminho.replace(/\\/g, '/').slice(inicioApi) : (caminho.startsWith('/') ? caminho : '/' + caminho);
const arquivo = process.env.IBI_AGENTES || join(homedir(), '.ibiapaba', 'agentes.json');
let config;
try { config = JSON.parse(readFileSync(arquivo, 'utf8')); } catch {
  sair(`Não achei ${arquivo}. Peça ao usuário para criar as chaves em Configurações → Integrações e IA e salvar o arquivo agentes.json nesse lugar.`, 5);
}
const chave = config.chaves?.[agente];
if (!chave) sair(`O arquivo ${arquivo} não tem a chave do agente "${agente}".`, 5);
const base = (process.env.IBI_URL || config.url || 'https://gestao.ibiapabasolar.duckdns.org').replace(/\/$/, '');

let corpo;
if (corpoArg !== undefined) {
  const texto = corpoArg === '-' ? readFileSync(0, 'utf8') : corpoArg;
  try { corpo = JSON.stringify(JSON.parse(texto)); } catch { sair('O corpo não é um JSON válido.', 2); }
}

let r;
try {
  r = await fetch(base + rota, {
    method: metodo,
    headers: { Authorization: `Bearer ${chave}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo,
    signal: AbortSignal.timeout(30000),
  });
} catch (e) { sair(`O sistema não respondeu em ${base}: ${e.message}`, 5); }

const tipo = r.headers.get('content-type') || '';
const texto = await r.text();
if (tipo.includes('application/json')) {
  let dados = texto;
  try { dados = JSON.stringify(JSON.parse(texto), null, 2); } catch {}
  (r.ok ? process.stdout : process.stderr).write(dados + '\n');
} else {
  (r.ok ? process.stdout : process.stderr).write(texto);
}
process.exit(r.ok ? 0 : r.status === 401 || r.status === 403 ? 3 : 1);
