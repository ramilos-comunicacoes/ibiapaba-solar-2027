// Banco de dados SQLite (embutido no Node, sem dependências externas).
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.IBI_DADOS || path.join(__dirname, '..', 'dados');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'ibiapaba.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL DEFAULT 'operador' CHECK (papel IN ('admin','operador','leitura')),
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sessoes (
  token TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS api_chaves (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  prefixo TEXT NOT NULL,
  hash TEXT NOT NULL UNIQUE,
  papel TEXT NOT NULL DEFAULT 'leitura' CHECK (papel IN ('admin','operador','leitura')),
  ativo INTEGER NOT NULL DEFAULT 1,
  ultimo_uso TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS usinas (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  uc_geradora TEXT,
  potencia_kwp REAL,
  geracao_media_kwh REAL,
  cidade TEXT,
  endereco TEXT,
  data_conexao TEXT,
  status TEXT NOT NULL DEFAULT 'operando' CHECK (status IN ('projeto','construcao','operando','manutencao','desativada')),
  observacoes TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS associados (
  id INTEGER PRIMARY KEY,
  tipo_pessoa TEXT NOT NULL DEFAULT 'PF' CHECK (tipo_pessoa IN ('PF','PJ')),
  nome TEXT NOT NULL,
  documento TEXT UNIQUE,
  email TEXT,
  telefone TEXT,
  cidade TEXT,
  endereco TEXT,
  categoria TEXT NOT NULL DEFAULT 'efetivo' CHECK (categoria IN ('fundador','efetivo','colaborador')),
  status TEXT NOT NULL DEFAULT 'em_analise' CHECK (status IN ('em_analise','ativo','suspenso','desligado')),
  data_admissao TEXT,
  observacoes TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS unidades (
  id INTEGER PRIMARY KEY,
  associado_id INTEGER NOT NULL REFERENCES associados(id) ON DELETE CASCADE,
  numero_uc TEXT NOT NULL UNIQUE,
  titular TEXT,
  endereco TEXT,
  cidade TEXT,
  classe TEXT NOT NULL DEFAULT 'residencial' CHECK (classe IN ('residencial','comercial','rural','industrial','poder_publico','outra')),
  consumo_medio_kwh REAL,
  ativa INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Percentual da capacidade de uma usina destinado a uma unidade consumidora (lista de rateio).
CREATE TABLE IF NOT EXISTS cotas (
  id INTEGER PRIMARY KEY,
  usina_id INTEGER NOT NULL REFERENCES usinas(id) ON DELETE CASCADE,
  unidade_id INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  percentual REAL NOT NULL CHECK (percentual > 0 AND percentual <= 100),
  inicio_vigencia TEXT NOT NULL,           -- AAAA-MM
  fim_vigencia TEXT,                       -- AAAA-MM (último mês válido) ou NULL
  assembleia_id INTEGER REFERENCES assembleias(id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS leituras (
  id INTEGER PRIMARY KEY,
  usina_id INTEGER NOT NULL REFERENCES usinas(id) ON DELETE CASCADE,
  referencia TEXT NOT NULL,                -- AAAA-MM
  geracao_kwh REAL NOT NULL,
  observacoes TEXT,
  UNIQUE (usina_id, referencia)
);

CREATE TABLE IF NOT EXISTS faturas (
  id INTEGER PRIMARY KEY,
  referencia TEXT NOT NULL,                -- AAAA-MM
  unidade_id INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  associado_id INTEGER NOT NULL REFERENCES associados(id) ON DELETE CASCADE,
  usina_id INTEGER REFERENCES usinas(id) ON DELETE SET NULL,
  percentual REAL,
  creditos_kwh REAL NOT NULL DEFAULT 0,
  tarifa_kwh REAL NOT NULL DEFAULT 0,
  valor_creditos REAL NOT NULL DEFAULT 0,
  desconto_percentual REAL NOT NULL DEFAULT 0,
  valor_cobrado REAL NOT NULL DEFAULT 0,
  vencimento TEXT,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','paga','cancelada')),
  pago_em TEXT,
  forma_pagamento TEXT,
  observacoes TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (unidade_id, referencia, usina_id)
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT,
  email TEXT,
  cidade TEXT,
  valor_conta REAL,
  etapa TEXT NOT NULL DEFAULT 'novo' CHECK (etapa IN ('novo','contato','proposta','documentos','assembleia','convertido','perdido')),
  origem TEXT DEFAULT 'manual',
  observacoes TEXT,
  associado_id INTEGER REFERENCES associados(id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS assembleias (
  id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,                      -- AAAA-MM-DD
  hora TEXT,
  hora_encerramento TEXT,
  tipo TEXT NOT NULL DEFAULT 'extraordinaria' CHECK (tipo IN ('ordinaria','extraordinaria')),
  assuntos_gerais TEXT,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','realizada')),
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Admissões e destinações de percentual deliberadas em assembleia.
CREATE TABLE IF NOT EXISTS assembleia_itens (
  id INTEGER PRIMARY KEY,
  assembleia_id INTEGER NOT NULL REFERENCES assembleias(id) ON DELETE CASCADE,
  associado_id INTEGER NOT NULL REFERENCES associados(id) ON DELETE CASCADE,
  unidade_id INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  usina_id INTEGER REFERENCES usinas(id) ON DELETE SET NULL,
  percentual REAL
);

CREATE TABLE IF NOT EXISTS atividades (
  id INTEGER PRIMARY KEY,
  quando TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  autor TEXT,
  acao TEXT NOT NULL,
  entidade TEXT,
  entidade_id INTEGER,
  detalhe TEXT
);

-- Conversas com cada interessado (CRM).
CREATE TABLE IF NOT EXISTS lead_interacoes (
  id INTEGER PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  quando TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  canal TEXT NOT NULL DEFAULT 'whatsapp' CHECK (canal IN ('whatsapp','instagram','telefone','presencial','email','outro')),
  resumo TEXT NOT NULL,
  autor TEXT
);

-- Tarefas do escritório (pessoas e agentes de IA).
CREATE TABLE IF NOT EXISTS tarefas (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  descricao TEXT,
  area TEXT NOT NULL DEFAULT 'administrativo' CHECK (area IN ('diretoria','administrativo','financeiro','comercial','marketing','tecnico','desenvolvimento')),
  status TEXT NOT NULL DEFAULT 'a_fazer' CHECK (status IN ('a_fazer','fazendo','aguardando','feito')),
  prioridade TEXT NOT NULL DEFAULT 'normal' CHECK (prioridade IN ('baixa','normal','alta')),
  prazo TEXT,                              -- AAAA-MM-DD
  responsavel TEXT,
  criado_por TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  concluido_em TEXT
);

-- Calendário de conteúdo (marketing).
CREATE TABLE IF NOT EXISTS conteudos (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  formato TEXT NOT NULL DEFAULT 'post' CHECK (formato IN ('post','carrossel','reels','story','video','motion','outro')),
  canal TEXT NOT NULL DEFAULT 'instagram' CHECK (canal IN ('instagram','facebook','whatsapp','tiktok','youtube','site','outro')),
  status TEXT NOT NULL DEFAULT 'ideia' CHECK (status IN ('ideia','roteiro','producao','revisao','aprovado','agendado','publicado')),
  publicar_em TEXT,                        -- AAAA-MM-DD HH:MM
  objetivo TEXT,
  roteiro TEXT,
  legenda TEXT,
  hashtags TEXT,
  link TEXT,
  observacoes TEXT,
  criado_por TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_tarefas_status ON tarefas(status);
CREATE INDEX IF NOT EXISTS idx_conteudos_data ON conteudos(publicar_em);
CREATE INDEX IF NOT EXISTS idx_interacoes_lead ON lead_interacoes(lead_id);
CREATE INDEX IF NOT EXISTS idx_unidades_assoc ON unidades(associado_id);
CREATE INDEX IF NOT EXISTS idx_cotas_usina ON cotas(usina_id);
CREATE INDEX IF NOT EXISTS idx_faturas_ref ON faturas(referencia);
CREATE INDEX IF NOT EXISTS idx_atividades_quando ON atividades(quando);
`);

// Colunas novas em bancos que já existiam.
function garantirColuna(tabela, coluna, tipo) {
  const tem = db.prepare(`PRAGMA table_info(${tabela})`).all().some((c) => c.name === coluna);
  if (!tem) db.exec(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`);
}
garantirColuna('leads', 'instagram', 'TEXT');
garantirColuna('leads', 'proximo_contato', 'TEXT');   // AAAA-MM-DD
garantirColuna('leads', 'responsavel', 'TEXT');

// Configurações padrão: dados do cartão CNPJ e das atas enviadas.
const PADRAO = {
  razao_social: 'Associação Ibiapaba Solar',
  nome_fantasia: 'Ibiapaba Solar',
  cnpj: '67.697.249/0001-79',
  endereco_sede: 'Sítio Bela Vista, s/n, Sala 01, Zona Rural, CEP 62336-000, Tianguá/CE',
  cidade_foro: 'Tianguá/CE',
  endereco_comercial: 'Av. Prefeito Jacques Nunes, 916, Dom Timóteo, Tianguá/CE',
  telefone: '(88) 9693-1114',
  whatsapp: '558896931114',
  email: 'associacaoibiapabasolar@gmail.com',
  site: 'ibiapabasolar.nabio.pro',
  distribuidora: 'Enel Distribuição Ceará',
  presidente_nome: 'Taiane Silva de Lima Macário',
  presidente_cpf: '',
  vice_nome: 'Solimar José de Lima',
  vice_cpf: '',
  tesoureira_nome: 'Conceição de Maria Vieira Araújo',
  tesoureira_cpf: '',
  mandato: '2026/2029',
  // Regras de cobrança (ajustáveis em Configurações).
  modo_cobranca: 'desconto',       // 'desconto' | 'fixo_percentual'
  desconto_percentual: '20',
  tarifa_referencia_kwh: '0.95',
  valor_por_ponto_percentual: '0',
  dia_vencimento: '10',
  max_percentual_por_titular: '25',
};
const insertCfg = db.prepare('INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)');
for (const [k, v] of Object.entries(PADRAO)) insertCfg.run(k, v);

function getConfig() {
  const out = {};
  for (const r of db.prepare('SELECT chave, valor FROM config').all()) out[r.chave] = r.valor;
  return out;
}

function tx(fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

module.exports = { db, getConfig, tx, DATA_DIR };
