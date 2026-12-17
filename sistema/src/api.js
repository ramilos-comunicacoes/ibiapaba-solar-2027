// Rotas da API. Cada rota tem uma descrição usada para gerar a documentação OpenAPI
// (útil para integrar agentes de IA ao sistema).
'use strict';
const { db, getConfig, tx } = require('./db');
const auth = require('./auth');
const { gerarAta } = require('./ata');

class Erro extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
const falha = (status, msg) => { throw new Erro(status, msg); };

/* ---------------- utilidades ---------------- */
const mesAtual = () => new Date().toISOString().slice(0, 7);
const proximoMes = (ref) => {
  const [a, m] = ref.split('-').map(Number);
  const d = new Date(a, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const validaRef = (ref) => /^\d{4}-(0[1-9]|1[0-2])$/.test(ref || '') || falha(400, 'Referência deve estar no formato AAAA-MM.');
const num = (v, padrao = null) => (v === '' || v === null || v === undefined ? padrao : Number(String(v).replace(',', '.')));
const r2 = (n) => Math.round(n * 100) / 100;
const soDigitos = (s) => String(s || '').replace(/\D/g, '');

function registrar(quem, acao, entidade, id, detalhe) {
  db.prepare('INSERT INTO atividades (autor, acao, entidade, entidade_id, detalhe) VALUES (?, ?, ?, ?, ?)')
    .run(quem ? quem.nome : 'sistema', acao, entidade, id ?? null, detalhe ?? null);
}

// Insere/atualiza só os campos permitidos.
function inserir(tabela, campos, dados) {
  const cols = campos.filter((c) => dados[c] !== undefined);
  if (!cols.length) falha(400, 'Nenhum dado enviado.');
  const sql = `INSERT INTO ${tabela} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`;
  const info = db.prepare(sql).run(...cols.map((c) => dados[c]));
  return Number(info.lastInsertRowid);
}
function atualizar(tabela, campos, id, dados, extra = '') {
  const cols = campos.filter((c) => dados[c] !== undefined);
  if (!cols.length) falha(400, 'Nenhum dado enviado.');
  const sql = `UPDATE ${tabela} SET ${cols.map((c) => `${c} = ?`).join(', ')}${extra} WHERE id = ?`;
  const info = db.prepare(sql).run(...cols.map((c) => dados[c]), id);
  if (!info.changes) falha(404, 'Registro não encontrado.');
}
function buscar(tabela, id) {
  return db.prepare(`SELECT * FROM ${tabela} WHERE id = ?`).get(id) || falha(404, 'Registro não encontrado.');
}

function traduzErroSql(e) {
  const m = String(e.message);
  if (m.includes('UNIQUE')) {
    if (m.includes('associados.documento')) return new Erro(409, 'Já existe um associado com este CPF/CNPJ.');
    if (m.includes('unidades.numero_uc')) return new Erro(409, 'Esta unidade consumidora já está cadastrada.');
    if (m.includes('usuarios.email')) return new Erro(409, 'Já existe um usuário com este e-mail.');
    return new Erro(409, 'Registro duplicado.');
  }
  if (m.includes('CHECK')) {
    // Mostra os valores aceitos (ajuda pessoas e agentes de IA a corrigir o pedido).
    const regra = m.match(/CHECK constraint failed: (\w+) IN \(([^)]*)\)/);
    return new Erro(400, regra ? `Valor inválido em "${regra[1]}". Aceitos: ${regra[2].replace(/'/g, '')}.` : 'Valor inválido em um dos campos.');
  }
  if (m.includes('FOREIGN KEY')) return new Erro(400, 'Referência a um registro que não existe.');
  if (m.includes('NOT NULL')) return new Erro(400, 'Preencha os campos obrigatórios.');
  return null;
}

/* ---------------- regras de rateio ---------------- */
const VIGENTE = `c.inicio_vigencia <= ? AND (c.fim_vigencia IS NULL OR c.fim_vigencia >= ?)`;

function ocupacaoUsina(usinaId, ref = mesAtual()) {
  return db.prepare(`SELECT COALESCE(SUM(c.percentual),0) t FROM cotas c WHERE c.usina_id = ? AND ${VIGENTE}`)
    .get(usinaId, ref, ref).t;
}

function rateioUsina(usinaId, ref = mesAtual()) {
  return db.prepare(`
    SELECT c.id, c.percentual, c.inicio_vigencia, c.fim_vigencia, c.assembleia_id,
           u.id unidade_id, u.numero_uc, u.classe, u.cidade uc_cidade, u.consumo_medio_kwh,
           a.id associado_id, a.nome associado, a.documento, a.status associado_status
    FROM cotas c
    JOIN unidades u ON u.id = c.unidade_id
    JOIN associados a ON a.id = u.associado_id
    WHERE c.usina_id = ? AND ${VIGENTE}
    ORDER BY a.nome`).all(usinaId, ref, ref);
}

function adicionarCota(dados, quem) {
  const usina = buscar('usinas', num(dados.usina_id));
  const unidade = buscar('unidades', num(dados.unidade_id));
  const pct = num(dados.percentual);
  const inicio = dados.inicio_vigencia || proximoMes(mesAtual());
  validaRef(inicio);
  if (!(pct > 0 && pct <= 100)) falha(400, 'Percentual deve ser maior que 0 e no máximo 100.');
  if (!unidade.ativa) falha(400, 'Esta unidade consumidora está inativa.');
  const assoc = buscar('associados', unidade.associado_id);
  if (assoc.status === 'desligado') falha(400, 'Associado desligado não pode receber cota.');

  const ocupado = ocupacaoUsina(usina.id, inicio);
  if (ocupado + pct > 100.0001) {
    falha(400, `A usina ${usina.nome} tem ${r2(100 - ocupado)}% disponíveis em ${inicio}. Não cabem ${pct}%.`);
  }
  const avisos = [];
  const cfg = getConfig();
  const limite = num(cfg.max_percentual_por_titular, 0);
  const doTitular = db.prepare(`
    SELECT COALESCE(SUM(c.percentual),0) t FROM cotas c JOIN unidades u ON u.id = c.unidade_id
    WHERE c.usina_id = ? AND u.associado_id = ? AND ${VIGENTE}`).get(usina.id, assoc.id, inicio, inicio).t;
  if (limite && doTitular + pct > limite) {
    avisos.push(`${assoc.nome} passará a ter ${r2(doTitular + pct)}% desta usina, acima do limite de referência de ${limite}% por titular.`);
  }
  const id = inserir('cotas', ['usina_id', 'unidade_id', 'percentual', 'inicio_vigencia', 'fim_vigencia', 'assembleia_id'], {
    usina_id: usina.id, unidade_id: unidade.id, percentual: pct, inicio_vigencia: inicio,
    fim_vigencia: dados.fim_vigencia || null, assembleia_id: dados.assembleia_id ?? null,
  });
  registrar(quem, 'cota adicionada', 'cotas', id, `${pct}% da usina ${usina.nome} para UC ${unidade.numero_uc} a partir de ${inicio}`);
  return { id, avisos };
}

/* ---------------- faturamento ---------------- */
function calcularValores(f, cfg) {
  const creditos = num(f.creditos_kwh, 0);
  const tarifa = num(f.tarifa_kwh, 0);
  const desconto = num(f.desconto_percentual, num(cfg.desconto_percentual, 0));
  const valorCreditos = r2(creditos * tarifa);
  let cobrado;
  if (cfg.modo_cobranca === 'fixo_percentual') {
    cobrado = r2(num(cfg.valor_por_ponto_percentual, 0) * num(f.percentual, 0));
  } else {
    cobrado = r2(valorCreditos * (1 - desconto / 100));
  }
  return { creditos_kwh: creditos, tarifa_kwh: tarifa, desconto_percentual: desconto, valor_creditos: valorCreditos, valor_cobrado: cobrado };
}

function gerarFaturas(ref, usinaId, quem) {
  validaRef(ref);
  const cfg = getConfig();
  const usinas = usinaId ? [buscar('usinas', usinaId)] : db.prepare("SELECT * FROM usinas WHERE status != 'desativada'").all();
  const venc = `${proximoMes(ref)}-${String(num(cfg.dia_vencimento, 10)).padStart(2, '0')}`;
  let criadas = 0, existentes = 0;
  const semLeitura = [];
  tx(() => {
    for (const us of usinas) {
      const leitura = db.prepare('SELECT geracao_kwh FROM leituras WHERE usina_id = ? AND referencia = ?').get(us.id, ref);
      if (!leitura) semLeitura.push(us.nome);
      for (const c of rateioUsina(us.id, ref)) {
        const ja = db.prepare('SELECT id FROM faturas WHERE unidade_id = ? AND referencia = ? AND usina_id = ?').get(c.unidade_id, ref, us.id);
        if (ja) { existentes++; continue; }
        const base = {
          percentual: c.percentual,
          creditos_kwh: leitura ? r2(leitura.geracao_kwh * c.percentual / 100) : 0,
          tarifa_kwh: num(cfg.tarifa_referencia_kwh, 0),
        };
        const v = calcularValores(base, cfg);
        inserir('faturas', ['referencia', 'unidade_id', 'associado_id', 'usina_id', 'percentual', 'creditos_kwh', 'tarifa_kwh',
          'valor_creditos', 'desconto_percentual', 'valor_cobrado', 'vencimento'], {
          referencia: ref, unidade_id: c.unidade_id, associado_id: c.associado_id, usina_id: us.id, percentual: c.percentual,
          ...v, vencimento: venc,
        });
        criadas++;
      }
    }
  });
  registrar(quem, 'faturamento gerado', 'faturas', null, `${ref}: ${criadas} novas, ${existentes} já existiam`);
  return { criadas, existentes, sem_leitura: semLeitura, vencimento: venc };
}

/* ---------------- painel ---------------- */
function painel() {
  const ref = mesAtual();
  const hoje = new Date().toISOString().slice(0, 10);
  const usinas = db.prepare('SELECT * FROM usinas ORDER BY nome').all().map((u) => {
    const ult = db.prepare('SELECT referencia, geracao_kwh FROM leituras WHERE usina_id = ? ORDER BY referencia DESC LIMIT 1').get(u.id);
    return { ...u, ocupado: r2(ocupacaoUsina(u.id, ref)), ultima_leitura: ult || null };
  });
  const assoc = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM associados GROUP BY status').all().map((r) => [r.status, r.n]));
  const funil = Object.fromEntries(db.prepare('SELECT etapa, COUNT(*) n FROM leads GROUP BY etapa').all().map((r) => [r.etapa, r.n]));
  const mesFat = db.prepare(`SELECT referencia FROM faturas WHERE status != 'cancelada' ORDER BY referencia DESC LIMIT 1`).get();
  const refFat = mesFat ? mesFat.referencia : ref;
  const fat = db.prepare(`
    SELECT COUNT(*) qtd,
      COALESCE(SUM(valor_cobrado),0) total,
      COALESCE(SUM(CASE WHEN status='paga' THEN valor_cobrado END),0) pago,
      COALESCE(SUM(CASE WHEN status='aberta' THEN valor_cobrado END),0) aberto,
      COALESCE(SUM(valor_creditos - valor_cobrado),0) economia
    FROM faturas WHERE referencia = ? AND status != 'cancelada'`).get(refFat);
  const vencido = db.prepare(`SELECT COUNT(*) qtd, COALESCE(SUM(valor_cobrado),0) total FROM faturas WHERE status='aberta' AND vencimento < ?`).get(hoje);
  const serie = db.prepare(`
    SELECT referencia, SUM(valor_cobrado) cobrado, SUM(CASE WHEN status='paga' THEN valor_cobrado ELSE 0 END) pago,
           SUM(valor_creditos - valor_cobrado) economia
    FROM faturas WHERE status != 'cancelada' GROUP BY referencia ORDER BY referencia DESC LIMIT 6`).all().reverse();
  const unidades = db.prepare('SELECT COUNT(*) n FROM unidades WHERE ativa = 1').get().n;
  const atividades = db.prepare('SELECT * FROM atividades ORDER BY id DESC LIMIT 8').all();
  const tarefas = db.prepare(`SELECT COUNT(*) abertas, COALESCE(SUM(CASE WHEN prazo < ? THEN 1 ELSE 0 END),0) atrasadas FROM tarefas WHERE status != 'feito'`).get(hoje);
  const fimSemana = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const conteudos = db.prepare(`SELECT id, titulo, formato, status, publicar_em FROM conteudos
    WHERE publicar_em IS NOT NULL AND substr(publicar_em,1,10) BETWEEN ? AND ? ORDER BY publicar_em`).all(hoje, fimSemana);
  const retornos = db.prepare(`SELECT COUNT(*) n FROM leads WHERE proximo_contato IS NOT NULL AND proximo_contato <= ? AND etapa NOT IN ('convertido','perdido')`).get(hoje).n;
  return { referencia: ref, usinas, associados: assoc, unidades, funil, faturamento: { referencia: refFat, ...fat }, vencido, serie, atividades, tarefas, conteudos, retornos };
}

/* ---------------- definição das rotas ---------------- */
// papel mínimo: leitura < operador < admin
const ASSOC_CAMPOS = ['tipo_pessoa', 'nome', 'documento', 'email', 'telefone', 'cidade', 'endereco', 'categoria', 'status', 'data_admissao', 'observacoes'];
const UC_CAMPOS = ['associado_id', 'numero_uc', 'titular', 'endereco', 'cidade', 'classe', 'consumo_medio_kwh', 'ativa'];
const USINA_CAMPOS = ['nome', 'uc_geradora', 'potencia_kwp', 'geracao_media_kwh', 'cidade', 'endereco', 'data_conexao', 'status', 'observacoes'];
const LEAD_CAMPOS = ['nome', 'telefone', 'email', 'cidade', 'valor_conta', 'etapa', 'origem', 'observacoes', 'associado_id', 'instagram', 'proximo_contato', 'responsavel'];
const TAREFA_CAMPOS = ['titulo', 'descricao', 'area', 'status', 'prioridade', 'prazo', 'responsavel'];
const CONTEUDO_CAMPOS = ['titulo', 'formato', 'canal', 'status', 'publicar_em', 'objetivo', 'roteiro', 'legenda', 'hashtags', 'link', 'observacoes'];
// Os seis agentes do escritório de IA e o acesso de cada um.
const AGENTES = [
  ['tecnico', 'Agente Técnico', 'operador'], ['administrativo', 'Agente Administrativo', 'operador'],
  ['financeiro', 'Agente Financeiro', 'operador'], ['comercial', 'Agente Comercial', 'operador'],
  ['marketing', 'Agente de Marketing', 'operador'], ['desenvolvedor', 'Agente Desenvolvedor', 'leitura'],
];
const ASSEMB_CAMPOS = ['data', 'hora', 'hora_encerramento', 'tipo', 'assuntos_gerais'];
const CONFIG_CAMPOS = Object.keys({
  razao_social: 1, nome_fantasia: 1, cnpj: 1, endereco_sede: 1, cidade_foro: 1, endereco_comercial: 1, telefone: 1, whatsapp: 1,
  email: 1, site: 1, distribuidora: 1, presidente_nome: 1, presidente_cpf: 1, vice_nome: 1, vice_cpf: 1, tesoureira_nome: 1,
  tesoureira_cpf: 1, mandato: 1, modo_cobranca: 1, desconto_percentual: 1, tarifa_referencia_kwh: 1, valor_por_ponto_percentual: 1,
  dia_vencimento: 1, max_percentual_por_titular: 1,
});

const limpaAssoc = (b) => {
  const d = { ...b };
  if (d.documento !== undefined) d.documento = d.documento ? String(d.documento).trim() : null;
  if (d.nome !== undefined) d.nome = String(d.nome).trim() || falha(400, 'Informe o nome.');
  return d;
};

// Atrás do Caddy/Nginx com HTTPS, o cookie só trafega cifrado.
const cookieSeguro = (req) => (req.headers['x-forwarded-proto'] === 'https' || process.env.IBI_HTTPS === '1' ? '; Secure' : '');

// Versão em produção: o commit do Git lido direto dos arquivos (o usuário do serviço não roda git).
function versaoGit() {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '..', '..', '.git');
  try {
    const head = fs.readFileSync(path.join(dir, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref: ')) return head.slice(0, 7);
    const ref = head.slice(5);
    try { return fs.readFileSync(path.join(dir, ref), 'utf8').trim().slice(0, 7); } catch {}
    const linha = fs.readFileSync(path.join(dir, 'packed-refs'), 'utf8').split('\n').find((l) => l.endsWith(' ' + ref));
    return linha ? linha.slice(0, 7) : 'desconhecida';
  } catch { return 'desconhecida'; }
}
const VERSAO = { versao: versaoGit(), iniciado_em: new Date().toISOString() };

const rotas = [
  { m: 'GET', p: '/api/versao', publico: true, doc: 'Versão (commit) em execução e quando o servidor iniciou.', h: () => VERSAO },
  /* ---- sessão ---- */
  { m: 'POST', p: '/api/login', publico: true, doc: 'Entrar com e-mail e senha. Cria o cookie de sessão.',
    h: ({ body, req, res }) => {
      const u = db.prepare('SELECT * FROM usuarios WHERE email = ? AND ativo = 1').get(String(body.email || '').trim().toLowerCase());
      if (!u || !auth.confereSenha(String(body.senha || ''), u.senha_hash)) falha(401, 'E-mail ou senha incorretos.');
      const token = auth.criarSessao(u.id);
      res.setHeader('Set-Cookie', `ibi_sessao=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${12 * 3600}${cookieSeguro(req)}`);
      registrar(u, 'entrou no sistema', 'usuarios', u.id);
      return { id: u.id, nome: u.nome, email: u.email, papel: u.papel };
    } },
  { m: 'POST', p: '/api/logout', publico: true, doc: 'Sair do sistema.',
    h: ({ req, res }) => {
      auth.encerrarSessao(auth.lerCookie(req, 'ibi_sessao'));
      res.setHeader('Set-Cookie', `ibi_sessao=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${cookieSeguro(req)}`);
      return { ok: true };
    } },
  { m: 'GET', p: '/api/eu', papel: 'leitura', doc: 'Quem está conectado.', h: ({ quem }) => quem },
  { m: 'POST', p: '/api/eu/senha', papel: 'leitura', doc: 'Trocar a própria senha.',
    h: ({ quem, body }) => {
      if (quem.tipo !== 'usuario') falha(400, 'Somente usuários podem trocar senha.');
      const u = buscar('usuarios', quem.id);
      if (!auth.confereSenha(String(body.senha_atual || ''), u.senha_hash)) falha(400, 'Senha atual incorreta.');
      if (String(body.nova_senha || '').length < 8) falha(400, 'A nova senha precisa de pelo menos 8 caracteres.');
      db.prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(auth.hashSenha(body.nova_senha), u.id);
      registrar(quem, 'trocou a senha', 'usuarios', u.id);
      return { ok: true };
    } },

  /* ---- painel ---- */
  { m: 'GET', p: '/api/painel', papel: 'leitura', doc: 'Resumo geral: ocupação das usinas, associados, funil e faturamento.', h: () => painel() },

  /* ---- associados ---- */
  { m: 'GET', p: '/api/associados', papel: 'leitura', doc: 'Listar associados. Filtros: ?busca=texto&status=ativo',
    h: ({ q }) => {
      const ref = mesAtual();
      const busca = `%${q.busca || ''}%`;
      return db.prepare(`
        SELECT a.*, (SELECT COUNT(*) FROM unidades u WHERE u.associado_id = a.id) unidades,
          (SELECT COALESCE(SUM(c.percentual),0) FROM cotas c JOIN unidades u ON u.id=c.unidade_id
             WHERE u.associado_id = a.id AND ${VIGENTE}) percentual_total,
          (SELECT COUNT(*) FROM faturas f WHERE f.associado_id = a.id AND f.status='aberta' AND f.vencimento < date('now','localtime')) faturas_vencidas
        FROM associados a
        WHERE (a.nome LIKE ? OR IFNULL(a.documento,'') LIKE ? OR IFNULL(a.cidade,'') LIKE ? OR IFNULL(a.telefone,'') LIKE ?)
          AND (? = '' OR a.status = ?)
        ORDER BY a.nome`).all(ref, ref, busca, busca, busca, busca, q.status || '', q.status || '');
    } },
  { m: 'GET', p: '/api/associados/:id', papel: 'leitura', doc: 'Ficha completa do associado com unidades, cotas e faturas.',
    h: ({ params }) => {
      const a = buscar('associados', params.id);
      const ref = mesAtual();
      a.unidades = db.prepare('SELECT * FROM unidades WHERE associado_id = ? ORDER BY numero_uc').all(a.id);
      a.cotas = db.prepare(`
        SELECT c.*, us.nome usina, u.numero_uc,
          CASE WHEN ${VIGENTE} THEN 1 ELSE 0 END vigente
        FROM cotas c JOIN unidades u ON u.id = c.unidade_id JOIN usinas us ON us.id = c.usina_id
        WHERE u.associado_id = ? ORDER BY c.inicio_vigencia DESC`).all(ref, ref, a.id);
      a.faturas = db.prepare(`
        SELECT f.*, u.numero_uc FROM faturas f JOIN unidades u ON u.id = f.unidade_id
        WHERE f.associado_id = ? ORDER BY f.referencia DESC LIMIT 36`).all(a.id);
      return a;
    } },
  { m: 'POST', p: '/api/associados', papel: 'operador', doc: 'Cadastrar associado.',
    h: ({ body, quem }) => {
      const id = inserir('associados', ASSOC_CAMPOS, limpaAssoc(body));
      registrar(quem, 'associado cadastrado', 'associados', id, body.nome);
      return buscar('associados', id);
    } },
  { m: 'PATCH', p: '/api/associados/:id', papel: 'operador', doc: 'Atualizar associado.',
    h: ({ body, params, quem }) => {
      atualizar('associados', ASSOC_CAMPOS, params.id, limpaAssoc(body), ", atualizado_em = datetime('now','localtime')");
      registrar(quem, 'associado atualizado', 'associados', params.id, Object.keys(body).join(', '));
      return buscar('associados', params.id);
    } },
  { m: 'DELETE', p: '/api/associados/:id', papel: 'admin', doc: 'Excluir associado (apaga unidades, cotas e faturas dele).',
    h: ({ params, quem }) => {
      const a = buscar('associados', params.id);
      db.prepare('DELETE FROM associados WHERE id = ?').run(a.id);
      registrar(quem, 'associado excluído', 'associados', a.id, a.nome);
      return { ok: true };
    } },

  /* ---- unidades consumidoras ---- */
  { m: 'GET', p: '/api/unidades', papel: 'leitura', doc: 'Listar unidades consumidoras. Filtro: ?associado_id=1&busca=',
    h: ({ q }) => {
      const busca = `%${q.busca || ''}%`;
      return db.prepare(`
        SELECT u.*, a.nome associado FROM unidades u JOIN associados a ON a.id = u.associado_id
        WHERE (? = '' OR u.associado_id = ?) AND (u.numero_uc LIKE ? OR a.nome LIKE ? OR IFNULL(u.cidade,'') LIKE ?)
        ORDER BY a.nome, u.numero_uc`).all(q.associado_id || '', q.associado_id || '', busca, busca, busca);
    } },
  { m: 'POST', p: '/api/unidades', papel: 'operador', doc: 'Cadastrar unidade consumidora (UC da Enel) de um associado.',
    h: ({ body, quem }) => {
      if (!String(body.numero_uc || '').trim()) falha(400, 'Informe o número da UC.');
      buscar('associados', num(body.associado_id));
      const id = inserir('unidades', UC_CAMPOS, { ...body, numero_uc: String(body.numero_uc).trim() });
      registrar(quem, 'UC cadastrada', 'unidades', id, body.numero_uc);
      return buscar('unidades', id);
    } },
  { m: 'PATCH', p: '/api/unidades/:id', papel: 'operador', doc: 'Atualizar unidade consumidora.',
    h: ({ body, params, quem }) => {
      atualizar('unidades', UC_CAMPOS, params.id, body);
      registrar(quem, 'UC atualizada', 'unidades', params.id);
      return buscar('unidades', params.id);
    } },
  { m: 'DELETE', p: '/api/unidades/:id', papel: 'admin', doc: 'Excluir unidade consumidora.',
    h: ({ params, quem }) => {
      const u = buscar('unidades', params.id);
      db.prepare('DELETE FROM unidades WHERE id = ?').run(u.id);
      registrar(quem, 'UC excluída', 'unidades', u.id, u.numero_uc);
      return { ok: true };
    } },

  /* ---- usinas ---- */
  { m: 'GET', p: '/api/usinas', papel: 'leitura', doc: 'Listar usinas com ocupação atual.',
    h: () => db.prepare('SELECT * FROM usinas ORDER BY nome').all().map((u) => ({ ...u, ocupado: r2(ocupacaoUsina(u.id)) })) },
  { m: 'GET', p: '/api/usinas/:id', papel: 'leitura', doc: 'Detalhe da usina com rateio do mês (?referencia=AAAA-MM) e leituras.',
    h: ({ params, q }) => {
      const u = buscar('usinas', params.id);
      const ref = q.referencia || mesAtual();
      validaRef(ref);
      u.referencia = ref;
      u.rateio = rateioUsina(u.id, ref);
      u.ocupado = r2(u.rateio.reduce((s, c) => s + c.percentual, 0));
      u.leituras = db.prepare('SELECT * FROM leituras WHERE usina_id = ? ORDER BY referencia DESC LIMIT 24').all(u.id);
      u.agendadas = db.prepare(`
        SELECT c.*, un.numero_uc, a.nome associado FROM cotas c JOIN unidades un ON un.id=c.unidade_id
        JOIN associados a ON a.id = un.associado_id WHERE c.usina_id = ? AND c.inicio_vigencia > ? ORDER BY c.inicio_vigencia`).all(u.id, ref);
      return u;
    } },
  { m: 'POST', p: '/api/usinas', papel: 'operador', doc: 'Cadastrar usina.',
    h: ({ body, quem }) => {
      const id = inserir('usinas', USINA_CAMPOS, body);
      registrar(quem, 'usina cadastrada', 'usinas', id, body.nome);
      return buscar('usinas', id);
    } },
  { m: 'PATCH', p: '/api/usinas/:id', papel: 'operador', doc: 'Atualizar usina.',
    h: ({ body, params, quem }) => {
      atualizar('usinas', USINA_CAMPOS, params.id, body);
      registrar(quem, 'usina atualizada', 'usinas', params.id);
      return buscar('usinas', params.id);
    } },
  { m: 'DELETE', p: '/api/usinas/:id', papel: 'admin', doc: 'Excluir usina.',
    h: ({ params, quem }) => {
      const u = buscar('usinas', params.id);
      db.prepare('DELETE FROM usinas WHERE id = ?').run(u.id);
      registrar(quem, 'usina excluída', 'usinas', u.id, u.nome);
      return { ok: true };
    } },
  { m: 'PUT', p: '/api/usinas/:id/leituras', papel: 'operador', doc: 'Registrar a geração do mês: { referencia, geracao_kwh }.',
    h: ({ body, params, quem }) => {
      const u = buscar('usinas', params.id);
      validaRef(body.referencia);
      const g = num(body.geracao_kwh);
      if (!(g >= 0)) falha(400, 'Informe a geração em kWh.');
      db.prepare(`INSERT INTO leituras (usina_id, referencia, geracao_kwh, observacoes) VALUES (?, ?, ?, ?)
        ON CONFLICT(usina_id, referencia) DO UPDATE SET geracao_kwh = excluded.geracao_kwh, observacoes = excluded.observacoes`)
        .run(u.id, body.referencia, g, body.observacoes || null);
      registrar(quem, 'geração registrada', 'usinas', u.id, `${u.nome} ${body.referencia}: ${g} kWh`);
      return { ok: true };
    } },
  { m: 'GET', p: '/api/usinas/:id/rateio.csv', papel: 'leitura', csv: true, doc: 'Lista de rateio da usina para enviar à distribuidora (?referencia=AAAA-MM).',
    h: ({ params, q }) => {
      const u = buscar('usinas', params.id);
      const ref = q.referencia || mesAtual();
      const linhas = [['Usina', 'UC geradora', 'Referência', 'UC beneficiária', 'Titular', 'CPF/CNPJ', 'Percentual (%)']];
      for (const c of rateioUsina(u.id, ref)) {
        linhas.push([u.nome, u.uc_geradora || '', ref, c.numero_uc, c.associado, c.documento || '', String(c.percentual).replace('.', ',')]);
      }
      return { nome: `rateio-${u.nome}-${ref}.csv`, linhas };
    } },

  /* ---- cotas (rateio) ---- */
  { m: 'POST', p: '/api/cotas', papel: 'operador', doc: 'Destinar percentual de uma usina a uma UC: { usina_id, unidade_id, percentual, inicio_vigencia }.',
    h: ({ body, quem }) => adicionarCota(body, quem) },
  { m: 'PATCH', p: '/api/cotas/:id', papel: 'operador', doc: 'Encerrar ou ajustar cota: { fim_vigencia: "AAAA-MM" }.',
    h: ({ body, params, quem }) => {
      const c = buscar('cotas', params.id);
      if (body.fim_vigencia) validaRef(body.fim_vigencia);
      atualizar('cotas', ['fim_vigencia'], c.id, { fim_vigencia: body.fim_vigencia || null });
      registrar(quem, 'cota encerrada', 'cotas', c.id, `fim em ${body.fim_vigencia}`);
      return buscar('cotas', c.id);
    } },
  { m: 'DELETE', p: '/api/cotas/:id', papel: 'admin', doc: 'Apagar cota lançada por engano.',
    h: ({ params, quem }) => {
      const c = buscar('cotas', params.id);
      db.prepare('DELETE FROM cotas WHERE id = ?').run(c.id);
      registrar(quem, 'cota apagada', 'cotas', c.id);
      return { ok: true };
    } },

  /* ---- faturamento ---- */
  { m: 'GET', p: '/api/faturas', papel: 'leitura', doc: 'Listar cobranças. Filtros: ?referencia=AAAA-MM&status=aberta&associado_id=',
    h: ({ q }) => db.prepare(`
      SELECT f.*, a.nome associado, a.telefone, u.numero_uc, us.nome usina,
        CASE WHEN f.status='aberta' AND f.vencimento < date('now','localtime') THEN 1 ELSE 0 END vencida
      FROM faturas f JOIN associados a ON a.id = f.associado_id JOIN unidades u ON u.id = f.unidade_id
      LEFT JOIN usinas us ON us.id = f.usina_id
      WHERE (? = '' OR f.referencia = ?) AND (? = '' OR f.status = ?) AND (? = '' OR f.associado_id = ?)
      ORDER BY f.referencia DESC, a.nome`).all(q.referencia || '', q.referencia || '', q.status || '', q.status || '', q.associado_id || '', q.associado_id || '') },
  { m: 'POST', p: '/api/faturas/gerar', papel: 'operador', doc: 'Gerar as cobranças do mês a partir do rateio e da geração: { referencia, usina_id? }.',
    h: ({ body, quem }) => gerarFaturas(body.referencia, num(body.usina_id), quem) },
  { m: 'PATCH', p: '/api/faturas/:id', papel: 'operador', doc: 'Ajustar créditos/tarifa (recalcula) ou dar baixa: { creditos_kwh, tarifa_kwh, status, pago_em, forma_pagamento }.',
    h: ({ body, params, quem }) => {
      const f = buscar('faturas', params.id);
      const cfg = getConfig();
      const dados = {};
      if (['creditos_kwh', 'tarifa_kwh', 'desconto_percentual'].some((k) => body[k] !== undefined)) {
        Object.assign(dados, calcularValores({ ...f, ...body }, cfg));
      }
      for (const k of ['status', 'pago_em', 'forma_pagamento', 'vencimento', 'observacoes']) if (body[k] !== undefined) dados[k] = body[k];
      if (dados.status === 'paga' && !dados.pago_em) dados.pago_em = new Date().toISOString().slice(0, 10);
      if (dados.status === 'aberta') dados.pago_em = null;
      atualizar('faturas', ['creditos_kwh', 'tarifa_kwh', 'desconto_percentual', 'valor_creditos', 'valor_cobrado', 'status', 'pago_em', 'forma_pagamento', 'vencimento', 'observacoes'], f.id, dados);
      registrar(quem, dados.status === 'paga' ? 'cobrança paga' : 'cobrança atualizada', 'faturas', f.id, `${f.referencia}`);
      return buscar('faturas', f.id);
    } },
  { m: 'GET', p: '/api/faturas.csv', papel: 'leitura', csv: true, doc: 'Exportar cobranças em planilha (?referencia=AAAA-MM).',
    h: ({ q }) => {
      const rows = db.prepare(`
        SELECT f.*, a.nome associado, a.documento, u.numero_uc FROM faturas f
        JOIN associados a ON a.id=f.associado_id JOIN unidades u ON u.id=f.unidade_id
        WHERE (? = '' OR f.referencia = ?) ORDER BY f.referencia, a.nome`).all(q.referencia || '', q.referencia || '');
      const br = (n) => String(r2(n)).replace('.', ',');
      return {
        nome: `cobrancas-${q.referencia || 'todas'}.csv`,
        linhas: [['Referência', 'Associado', 'CPF/CNPJ', 'UC', 'Créditos (kWh)', 'Valor dos créditos', 'Desconto (%)', 'Valor cobrado', 'Vencimento', 'Status', 'Pago em'],
          ...rows.map((f) => [f.referencia, f.associado, f.documento || '', f.numero_uc, br(f.creditos_kwh), br(f.valor_creditos), br(f.desconto_percentual), br(f.valor_cobrado), f.vencimento || '', f.status, f.pago_em || ''])],
      };
    } },

  /* ---- funil comercial ---- */
  { m: 'GET', p: '/api/leads', papel: 'leitura', doc: 'Listar interessados (funil comercial). Filtros: ?etapa=&busca=&retornar=1 (só quem tem próximo contato até hoje).',
    h: ({ q }) => {
      const hoje = new Date().toISOString().slice(0, 10);
      const b = `%${q.busca || ''}%`;
      return db.prepare(`SELECT l.*, (SELECT COUNT(*) FROM lead_interacoes i WHERE i.lead_id = l.id) interacoes,
          (SELECT MAX(quando) FROM lead_interacoes i WHERE i.lead_id = l.id) ultimo_contato
        FROM leads l
        WHERE (? = '' OR l.etapa = ?)
          AND (? = '' OR l.nome LIKE ? OR l.cidade LIKE ? OR l.telefone LIKE ? OR l.instagram LIKE ?)
          AND (? = '' OR (l.proximo_contato IS NOT NULL AND l.proximo_contato <= ? AND l.etapa NOT IN ('convertido','perdido')))
        ORDER BY l.atualizado_em DESC`).all(q.etapa || '', q.etapa || '', q.busca || '', b, b, b, b, q.retornar ? '1' : '', hoje);
    } },
  { m: 'GET', p: '/api/leads/:id/interacoes', papel: 'leitura', doc: 'Histórico de conversas com o interessado.',
    h: ({ params }) => { buscar('leads', params.id); return db.prepare('SELECT * FROM lead_interacoes WHERE lead_id = ? ORDER BY quando DESC, id DESC').all(params.id); } },
  { m: 'POST', p: '/api/leads/:id/interacoes', papel: 'operador', doc: 'Registrar conversa: { canal: whatsapp|instagram|telefone|presencial|email|outro, resumo, proximo_contato?: AAAA-MM-DD, etapa? }.',
    h: ({ params, body, quem }) => tx(() => {
      const l = buscar('leads', params.id);
      if (!String(body.resumo || '').trim()) falha(400, 'Escreva um resumo da conversa.');
      const id = inserir('lead_interacoes', ['lead_id', 'canal', 'resumo', 'autor'], { lead_id: l.id, canal: body.canal || 'whatsapp', resumo: String(body.resumo).trim(), autor: quem.nome });
      const etapa = body.etapa || (l.etapa === 'novo' ? 'contato' : undefined);
      atualizar('leads', ['etapa', 'proximo_contato'], l.id, { etapa, proximo_contato: body.proximo_contato }, ", atualizado_em = datetime('now','localtime')");
      registrar(quem, 'conversa registrada', 'leads', l.id, l.nome);
      return buscar('lead_interacoes', id);
    }) },
  { m: 'POST', p: '/api/leads', papel: 'operador', doc: 'Cadastrar interessado.',
    h: ({ body, quem }) => {
      if (!String(body.nome || '').trim()) falha(400, 'Informe o nome.');
      const id = inserir('leads', LEAD_CAMPOS, body);
      registrar(quem, 'interessado cadastrado', 'leads', id, body.nome);
      return buscar('leads', id);
    } },
  { m: 'PATCH', p: '/api/leads/:id', papel: 'operador', doc: 'Atualizar interessado ou mudar de etapa.',
    h: ({ body, params, quem }) => {
      atualizar('leads', LEAD_CAMPOS, params.id, body, ", atualizado_em = datetime('now','localtime')");
      if (body.etapa) registrar(quem, `interessado movido para ${body.etapa}`, 'leads', params.id);
      return buscar('leads', params.id);
    } },
  { m: 'DELETE', p: '/api/leads/:id', papel: 'admin', doc: 'Excluir interessado.',
    h: ({ params, quem }) => { buscar('leads', params.id); db.prepare('DELETE FROM leads WHERE id = ?').run(params.id); registrar(quem, 'interessado excluído', 'leads', params.id); return { ok: true }; } },
  { m: 'POST', p: '/api/leads/:id/converter', papel: 'operador', doc: 'Transformar interessado em associado (em análise).',
    h: ({ params, body, quem }) => tx(() => {
      const l = buscar('leads', params.id);
      if (l.associado_id) falha(400, 'Este interessado já virou associado.');
      const id = inserir('associados', ASSOC_CAMPOS, limpaAssoc({
        nome: l.nome, telefone: l.telefone, email: l.email, cidade: l.cidade, documento: body.documento || null,
        tipo_pessoa: body.tipo_pessoa || 'PF', status: 'em_analise', observacoes: l.observacoes,
      }));
      db.prepare("UPDATE leads SET associado_id = ?, etapa = 'assembleia', atualizado_em = datetime('now','localtime') WHERE id = ?").run(id, l.id);
      registrar(quem, 'interessado virou associado', 'associados', id, l.nome);
      return buscar('associados', id);
    }) },
  { m: 'POST', p: '/api/publico/interesse', publico: true, doc: 'Formulário do site: { name, whatsapp, city, bill_value }. Não exige login.',
    h: ({ body }) => {
      const nome = String(body.name || body.nome || '').trim().slice(0, 120);
      if (!nome) falha(400, 'Informe o nome.');
      const id = inserir('leads', LEAD_CAMPOS, {
        nome, telefone: String(body.whatsapp || body.telefone || '').slice(0, 40), cidade: String(body.city || body.cidade || '').slice(0, 80),
        valor_conta: num(body.bill_value ?? body.valor_conta), origem: 'site', etapa: 'novo',
      });
      registrar(null, 'novo interessado pelo site', 'leads', id, nome);
      return { success: true };
    } },

  /* ---- assembleias e atas ---- */
  { m: 'GET', p: '/api/assembleias', papel: 'leitura', doc: 'Listar assembleias.',
    h: () => db.prepare(`SELECT s.*, (SELECT COUNT(*) FROM assembleia_itens i WHERE i.assembleia_id = s.id) itens FROM assembleias s ORDER BY data DESC`).all() },
  { m: 'GET', p: '/api/assembleias/:id', papel: 'leitura', doc: 'Detalhe da assembleia com admissões e destinações.',
    h: ({ params }) => {
      const s = buscar('assembleias', params.id);
      s.itens = db.prepare(`
        SELECT i.*, a.nome associado, a.documento, us.nome usina, un.numero_uc
        FROM assembleia_itens i JOIN associados a ON a.id = i.associado_id
        LEFT JOIN usinas us ON us.id = i.usina_id LEFT JOIN unidades un ON un.id = i.unidade_id
        WHERE i.assembleia_id = ?`).all(s.id);
      return s;
    } },
  { m: 'POST', p: '/api/assembleias', papel: 'operador', doc: 'Criar assembleia.',
    h: ({ body, quem }) => {
      if (!body.data) falha(400, 'Informe a data.');
      const id = inserir('assembleias', ASSEMB_CAMPOS, body);
      registrar(quem, 'assembleia criada', 'assembleias', id, body.data);
      return buscar('assembleias', id);
    } },
  { m: 'PATCH', p: '/api/assembleias/:id', papel: 'operador', doc: 'Atualizar assembleia.',
    h: ({ body, params }) => {
      const s = buscar('assembleias', params.id);
      if (s.status === 'realizada') falha(400, 'Assembleia já realizada não pode ser alterada.');
      atualizar('assembleias', ASSEMB_CAMPOS, s.id, body);
      return buscar('assembleias', s.id);
    } },
  { m: 'DELETE', p: '/api/assembleias/:id', papel: 'admin', doc: 'Excluir assembleia em rascunho.',
    h: ({ params, quem }) => {
      const s = buscar('assembleias', params.id);
      if (s.status === 'realizada') falha(400, 'Assembleia realizada não pode ser excluída.');
      db.prepare('DELETE FROM assembleias WHERE id = ?').run(s.id);
      registrar(quem, 'assembleia excluída', 'assembleias', s.id);
      return { ok: true };
    } },
  { m: 'POST', p: '/api/assembleias/:id/itens', papel: 'operador', doc: 'Incluir admissão/destinação: { associado_id, unidade_id, usina_id, percentual }.',
    h: ({ body, params }) => {
      const s = buscar('assembleias', params.id);
      if (s.status === 'realizada') falha(400, 'Assembleia já realizada.');
      buscar('associados', num(body.associado_id));
      if (body.unidade_id) {
        const un = buscar('unidades', num(body.unidade_id));
        if (un.associado_id !== num(body.associado_id)) falha(400, 'A UC escolhida não pertence a este associado.');
      }
      const id = inserir('assembleia_itens', ['assembleia_id', 'associado_id', 'unidade_id', 'usina_id', 'percentual'], {
        assembleia_id: s.id, associado_id: num(body.associado_id), unidade_id: num(body.unidade_id), usina_id: num(body.usina_id), percentual: num(body.percentual),
      });
      return { id };
    } },
  { m: 'DELETE', p: '/api/assembleias/:id/itens/:item', papel: 'operador', doc: 'Remover item da assembleia.',
    h: ({ params }) => {
      const s = buscar('assembleias', params.id);
      if (s.status === 'realizada') falha(400, 'Assembleia já realizada.');
      db.prepare('DELETE FROM assembleia_itens WHERE id = ? AND assembleia_id = ?').run(params.item, s.id);
      return { ok: true };
    } },
  { m: 'POST', p: '/api/assembleias/:id/realizar', papel: 'operador',
    doc: 'Registrar a assembleia como realizada: ativa os associados admitidos e lança as cotas a partir do mês seguinte.',
    h: ({ params, quem }) => {
      const s = buscar('assembleias', params.id);
      if (s.status === 'realizada') falha(400, 'Assembleia já realizada.');
      const itens = db.prepare('SELECT * FROM assembleia_itens WHERE assembleia_id = ?').all(s.id);
      const inicio = proximoMes(s.data.slice(0, 7));
      const avisos = [];
      tx(() => {
        for (const i of itens) {
          db.prepare(`UPDATE associados SET status = 'ativo', data_admissao = COALESCE(data_admissao, ?), atualizado_em = datetime('now','localtime') WHERE id = ?`)
            .run(s.data, i.associado_id);
          db.prepare(`UPDATE leads SET etapa = 'convertido', atualizado_em = datetime('now','localtime') WHERE associado_id = ?`).run(i.associado_id);
          if (i.unidade_id && i.usina_id && i.percentual) {
            const r = adicionarCota({ usina_id: i.usina_id, unidade_id: i.unidade_id, percentual: i.percentual, inicio_vigencia: inicio, assembleia_id: s.id }, quem);
            avisos.push(...r.avisos);
          }
        }
        db.prepare("UPDATE assembleias SET status = 'realizada' WHERE id = ?").run(s.id);
      });
      registrar(quem, 'assembleia realizada', 'assembleias', s.id, `${itens.length} deliberações aplicadas`);
      return { ok: true, inicio_vigencia: inicio, avisos };
    } },
  { m: 'GET', p: '/api/assembleias/:id/ata', papel: 'leitura', html: true, doc: 'Ata da assembleia pronta para imprimir (HTML).',
    h: ({ params }) => gerarAta(Number(params.id), { rateioUsina, proximoMes }) },

  /* ---- configurações, usuários, chaves de API ---- */
  { m: 'GET', p: '/api/config', papel: 'leitura', doc: 'Dados da associação e regras de cobrança.', h: () => getConfig() },
  { m: 'PATCH', p: '/api/config', papel: 'admin', doc: 'Alterar dados da associação e regras de cobrança.',
    h: ({ body, quem }) => {
      const up = db.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor');
      for (const k of CONFIG_CAMPOS) if (body[k] !== undefined) up.run(k, String(body[k]));
      registrar(quem, 'configurações alteradas', 'config', null, Object.keys(body).join(', '));
      return getConfig();
    } },
  { m: 'GET', p: '/api/usuarios', papel: 'admin', doc: 'Listar usuários.',
    h: () => db.prepare('SELECT id, nome, email, papel, ativo, criado_em FROM usuarios ORDER BY nome').all() },
  { m: 'POST', p: '/api/usuarios', papel: 'admin', doc: 'Criar usuário: { nome, email, senha, papel }.',
    h: ({ body, quem }) => {
      if (String(body.senha || '').length < 8) falha(400, 'A senha precisa de pelo menos 8 caracteres.');
      const id = inserir('usuarios', ['nome', 'email', 'senha_hash', 'papel'], {
        nome: body.nome, email: String(body.email || '').trim().toLowerCase(), senha_hash: auth.hashSenha(body.senha), papel: body.papel || 'operador',
      });
      registrar(quem, 'usuário criado', 'usuarios', id, body.email);
      return { id };
    } },
  { m: 'PATCH', p: '/api/usuarios/:id', papel: 'admin', doc: 'Alterar usuário: { nome, papel, ativo, senha }.',
    h: ({ body, params, quem }) => {
      const d = { nome: body.nome, papel: body.papel, ativo: body.ativo };
      if (body.senha) {
        if (String(body.senha).length < 8) falha(400, 'A senha precisa de pelo menos 8 caracteres.');
        d.senha_hash = auth.hashSenha(body.senha);
      }
      if (Number(params.id) === quem.id && (body.ativo === 0 || (body.papel && body.papel !== 'admin'))) falha(400, 'Você não pode tirar seu próprio acesso de administrador.');
      atualizar('usuarios', ['nome', 'papel', 'ativo', 'senha_hash'], params.id, d);
      registrar(quem, 'usuário alterado', 'usuarios', params.id);
      return { ok: true };
    } },
  { m: 'GET', p: '/api/chaves', papel: 'admin', doc: 'Listar chaves de API (para agentes de IA e integrações).',
    h: () => db.prepare('SELECT id, nome, prefixo, papel, ativo, ultimo_uso, criado_em FROM api_chaves ORDER BY id DESC').all() },
  { m: 'POST', p: '/api/chaves', papel: 'admin', doc: 'Criar chave de API: { nome, papel }. A chave só aparece uma vez.',
    h: ({ body, quem }) => {
      if (!String(body.nome || '').trim()) falha(400, 'Dê um nome à chave.');
      const r = auth.criarChaveApi(String(body.nome).trim(), body.papel || 'leitura');
      registrar(quem, 'chave de API criada', 'api_chaves', r.id, body.nome);
      return r;
    } },
  { m: 'PATCH', p: '/api/chaves/:id', papel: 'admin', doc: 'Ativar/desativar chave: { ativo }.',
    h: ({ body, params, quem }) => {
      atualizar('api_chaves', ['ativo'], params.id, { ativo: body.ativo ? 1 : 0 });
      registrar(quem, body.ativo ? 'chave reativada' : 'chave revogada', 'api_chaves', params.id);
      return { ok: true };
    } },
  { m: 'POST', p: '/api/chaves/escritorio', papel: 'admin', doc: 'Cria (ou recria) uma chave para cada agente do escritório de IA. Revoga as anteriores com o mesmo nome.',
    h: ({ quem, req }) => tx(() => {
      const chaves = {};
      for (const [k, nome, papel] of AGENTES) {
        db.prepare('UPDATE api_chaves SET ativo = 0 WHERE nome = ? AND ativo = 1').run(nome);
        chaves[k] = auth.criarChaveApi(nome, papel).chave;
      }
      registrar(quem, 'chaves do escritório de IA criadas', 'api_chaves', null, AGENTES.map((a) => a[1]).join(', '));
      const proto = req.headers['x-forwarded-proto'] || 'http';
      return { url: `${proto}://${req.headers.host}`, chaves };
    }) },

  /* ---- tarefas do escritório ---- */
  { m: 'GET', p: '/api/tarefas', papel: 'leitura', doc: 'Listar tarefas. Filtros: ?area=&status=&abertas=1 (tudo que não está feito)&atrasadas=1.',
    h: ({ q }) => {
      const hoje = new Date().toISOString().slice(0, 10);
      return db.prepare(`SELECT * FROM tarefas
        WHERE (? = '' OR area = ?) AND (? = '' OR status = ?) AND (? = '' OR status != 'feito')
          AND (? = '' OR (prazo IS NOT NULL AND prazo < ? AND status != 'feito'))
        ORDER BY CASE status WHEN 'feito' THEN 1 ELSE 0 END, CASE prioridade WHEN 'alta' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,
          COALESCE(prazo, '9999'), id DESC`).all(q.area || '', q.area || '', q.status || '', q.status || '', q.abertas ? '1' : '', q.atrasadas ? '1' : '', hoje);
    } },
  { m: 'POST', p: '/api/tarefas', papel: 'operador', doc: 'Criar tarefa: { titulo, descricao, area: diretoria|administrativo|financeiro|comercial|marketing|tecnico|desenvolvimento, prioridade: baixa|normal|alta, prazo: AAAA-MM-DD, responsavel }.',
    h: ({ body, quem }) => {
      if (!String(body.titulo || '').trim()) falha(400, 'Informe o título.');
      const id = inserir('tarefas', [...TAREFA_CAMPOS, 'criado_por'], { ...body, criado_por: quem.nome });
      registrar(quem, 'tarefa criada', 'tarefas', id, body.titulo);
      return buscar('tarefas', id);
    } },
  { m: 'PATCH', p: '/api/tarefas/:id', papel: 'operador', doc: 'Atualizar tarefa. status: a_fazer|fazendo|aguardando|feito.',
    h: ({ body, params, quem }) => {
      const extra = body.status === 'feito' ? ", concluido_em = datetime('now','localtime')" : body.status ? ', concluido_em = NULL' : '';
      atualizar('tarefas', TAREFA_CAMPOS, params.id, body, `, atualizado_em = datetime('now','localtime')${extra}`);
      if (body.status) registrar(quem, `tarefa: ${body.status.replace('_', ' ')}`, 'tarefas', params.id);
      return buscar('tarefas', params.id);
    } },
  { m: 'DELETE', p: '/api/tarefas/:id', papel: 'operador', doc: 'Excluir tarefa.',
    h: ({ params, quem }) => { const t = buscar('tarefas', params.id); db.prepare('DELETE FROM tarefas WHERE id = ?').run(t.id); registrar(quem, 'tarefa excluída', 'tarefas', t.id, t.titulo); return { ok: true }; } },

  /* ---- calendário de conteúdo ---- */
  { m: 'GET', p: '/api/conteudos', papel: 'leitura', doc: 'Listar conteúdos. Filtros: ?de=AAAA-MM-DD&ate=AAAA-MM-DD&status=&formato=.',
    h: ({ q }) => db.prepare(`SELECT * FROM conteudos
        WHERE (? = '' OR substr(publicar_em,1,10) >= ?) AND (? = '' OR substr(publicar_em,1,10) <= ?)
          AND (? = '' OR status = ?) AND (? = '' OR formato = ?)
        ORDER BY COALESCE(publicar_em, '9999'), id DESC`).all(q.de || '', q.de || '', q.ate || '', q.ate || '', q.status || '', q.status || '', q.formato || '', q.formato || '') },
  { m: 'GET', p: '/api/conteudos/:id', papel: 'leitura', doc: 'Ver um conteúdo.', h: ({ params }) => buscar('conteudos', params.id) },
  { m: 'POST', p: '/api/conteudos', papel: 'operador', doc: 'Criar conteúdo: { titulo, formato: post|carrossel|reels|story|video|motion|outro, canal: instagram|facebook|whatsapp|tiktok|youtube|site|outro, status: ideia|roteiro|producao|revisao|aprovado|agendado|publicado, publicar_em: "AAAA-MM-DD HH:MM", objetivo, roteiro, legenda, hashtags, link, observacoes }.',
    h: ({ body, quem }) => {
      if (!String(body.titulo || '').trim()) falha(400, 'Informe o título.');
      const id = inserir('conteudos', [...CONTEUDO_CAMPOS, 'criado_por'], { ...body, criado_por: quem.nome });
      registrar(quem, 'conteúdo criado', 'conteudos', id, body.titulo);
      return buscar('conteudos', id);
    } },
  { m: 'PATCH', p: '/api/conteudos/:id', papel: 'operador', doc: 'Atualizar conteúdo ou mudar o status.',
    h: ({ body, params, quem }) => {
      atualizar('conteudos', CONTEUDO_CAMPOS, params.id, body, ", atualizado_em = datetime('now','localtime')");
      if (body.status) registrar(quem, `conteúdo: ${body.status}`, 'conteudos', params.id);
      return buscar('conteudos', params.id);
    } },
  { m: 'DELETE', p: '/api/conteudos/:id', papel: 'operador', doc: 'Excluir conteúdo.',
    h: ({ params, quem }) => { const c = buscar('conteudos', params.id); db.prepare('DELETE FROM conteudos WHERE id = ?').run(c.id); registrar(quem, 'conteúdo excluído', 'conteudos', c.id, c.titulo); return { ok: true }; } },

  { m: 'GET', p: '/api/atividades', papel: 'leitura', doc: 'Histórico de ações no sistema (?limite=100).',
    h: ({ q }) => db.prepare('SELECT * FROM atividades ORDER BY id DESC LIMIT ?').all(Math.min(Number(q.limite) || 100, 1000)) },
];

module.exports = { rotas, Erro, traduzErroSql };
