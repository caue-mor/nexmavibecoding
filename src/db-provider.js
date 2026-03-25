/**
 * Camada de abstração do banco de dados.
 * Suporta SQLite (local) e Supabase (nuvem) via DB_PROVIDER no .env.
 *
 * Uso: DB_PROVIDER=supabase → usa Supabase
 *      DB_PROVIDER=sqlite (ou vazio) → usa SQLite local
 */

const provider = (process.env.DB_PROVIDER || 'sqlite').toLowerCase();

// ─── SQLite helpers ───────────────────────────────────────────────

function sqliteProvider() {
  const { getDb, initializeDatabase } = require('./db');
  return {
    name: 'sqlite',

    async initialize() {
      initializeDatabase();
    },

    // --- Clientes ---
    async listarClientesAtivos() {
      const db = getDb();
      return db.prepare('SELECT * FROM clientes WHERE ativo = 1 AND aceita_mensagem = 1 ORDER BY nome').all();
    },
    async listarTodosClientes() {
      const db = getDb();
      return db.prepare('SELECT * FROM clientes ORDER BY nome').all();
    },
    async buscarCliente(id) {
      const db = getDb();
      return db.prepare('SELECT * FROM clientes WHERE id = ?').get(id);
    },
    async criarCliente({ nome, telefone, email, canal, responsavel }) {
      const db = getDb();
      const result = db.prepare(
        'INSERT INTO clientes (nome, telefone, email, canal, responsavel) VALUES (?, ?, ?, ?, ?)'
      ).run(nome, telefone || null, email || null, canal || 'email', responsavel || null);
      return { id: result.lastInsertRowid };
    },
    async atualizarCliente(id, campos) {
      const db = getDb();
      const sets = [];
      const values = [];
      for (const [chave, valor] of Object.entries(campos)) {
        if (['nome', 'telefone', 'email', 'canal', 'ativo', 'aceita_mensagem', 'responsavel'].includes(chave)) {
          sets.push(`${chave} = ?`);
          values.push(valor);
        }
      }
      if (sets.length === 0) return null;
      sets.push("atualizado_em = datetime('now', 'localtime')");
      values.push(id);
      return db.prepare(`UPDATE clientes SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    },
    async desativarCliente(id) {
      return this.atualizarCliente(id, { ativo: 0 });
    },

    // --- Templates ---
    async buscarTemplate(tipoDia) {
      const db = getDb();
      return db.prepare('SELECT mensagem FROM templates WHERE tipo_dia = ?').get(tipoDia);
    },
    async listarTemplates() {
      const db = getDb();
      return db.prepare('SELECT * FROM templates ORDER BY id').all();
    },
    async atualizarTemplate(tipoDia, mensagem) {
      const db = getDb();
      return db.prepare(
        "UPDATE templates SET mensagem = ?, atualizado_em = datetime('now', 'localtime') WHERE tipo_dia = ?"
      ).run(mensagem, tipoDia);
    },

    // --- Logs ---
    async registrarEnvio({ clienteId, clienteNome, canal, mensagem, status, erro }) {
      const db = getDb();
      const agora = new Date();
      const data = agora.toISOString().split('T')[0];
      const hora = agora.toTimeString().split(' ')[0];
      return db.prepare(
        'INSERT INTO log_envios (data, hora, cliente_id, cliente_nome, canal, mensagem, status, erro) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(data, hora, clienteId, clienteNome, canal, mensagem, status, erro || null);
    },
    async buscarLogs({ data, status, limite } = {}) {
      const db = getDb();
      let sql = 'SELECT * FROM log_envios WHERE 1=1';
      const params = [];
      if (data) { sql += ' AND data = ?'; params.push(data); }
      if (status) { sql += ' AND status = ?'; params.push(status); }
      sql += ' ORDER BY id DESC';
      if (limite) { sql += ' LIMIT ?'; params.push(limite); }
      return db.prepare(sql).all(...params);
    },
    async resumoDiario(data) {
      const db = getDb();
      if (!data) data = new Date().toISOString().split('T')[0];
      const total = db.prepare('SELECT COUNT(*) as n FROM log_envios WHERE data = ?').get(data);
      const sucesso = db.prepare("SELECT COUNT(*) as n FROM log_envios WHERE data = ? AND status = 'sucesso'").get(data);
      const falha = db.prepare("SELECT COUNT(*) as n FROM log_envios WHERE data = ? AND status = 'falha'").get(data);
      const falhas = db.prepare("SELECT * FROM log_envios WHERE data = ? AND status = 'falha'").all(data);
      return {
        data,
        total: total.n,
        sucesso: sucesso.n,
        falha: falha.n,
        taxaSucesso: total.n > 0 ? ((sucesso.n / total.n) * 100).toFixed(1) + '%' : '0%',
        detalheFalhas: falhas,
      };
    },

    // --- Config ---
    async getConfig(chave) {
      const db = getDb();
      return db.prepare('SELECT valor FROM config WHERE chave = ?').get(chave);
    },
    async setConfig(chave, valor) {
      const db = getDb();
      return db.prepare('UPDATE config SET valor = ? WHERE chave = ?').run(valor, chave);
    },

    // --- Contagem ---
    async contarClientes() {
      const db = getDb();
      return db.prepare('SELECT COUNT(*) as n FROM clientes').get().n;
    },
  };
}

// ─── Supabase helpers ─────────────────────────────────────────────

function supabaseProvider() {
  const { getSupabase } = require('./supabase');

  function throwOnError(result) {
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }

  return {
    name: 'supabase',

    async initialize() {
      // Tabelas e seeds são criados via migration SQL no Supabase Dashboard.
      // Aqui apenas verificamos a conexão.
      const sb = getSupabase();
      const { error } = await sb.from('config').select('chave').limit(1);
      if (error) {
        throw new Error(
          'Não foi possível conectar ao Supabase. Verifique SUPABASE_URL e SUPABASE_ANON_KEY.\n' +
          'Execute a migration SQL no Supabase Dashboard antes de usar.\n' +
          'Erro: ' + error.message
        );
      }
    },

    // --- Clientes ---
    async listarClientesAtivos() {
      const sb = getSupabase();
      return throwOnError(await sb.from('clientes').select('*').eq('ativo', true).eq('aceita_mensagem', true).order('nome'));
    },
    async listarTodosClientes() {
      const sb = getSupabase();
      return throwOnError(await sb.from('clientes').select('*').order('nome'));
    },
    async buscarCliente(id) {
      const sb = getSupabase();
      const data = throwOnError(await sb.from('clientes').select('*').eq('id', id).single());
      return data;
    },
    async criarCliente({ nome, telefone, email, canal, responsavel }) {
      const sb = getSupabase();
      const data = throwOnError(await sb.from('clientes').insert({
        nome,
        telefone: telefone || null,
        email: email || null,
        canal: canal || 'email',
        responsavel: responsavel || null,
      }).select('id').single());
      return { id: data.id };
    },
    async atualizarCliente(id, campos) {
      const sb = getSupabase();
      const allowed = ['nome', 'telefone', 'email', 'canal', 'ativo', 'aceita_mensagem', 'responsavel'];
      const update = {};
      for (const [k, v] of Object.entries(campos)) {
        if (allowed.includes(k)) update[k] = v;
      }
      if (Object.keys(update).length === 0) return null;
      update.atualizado_em = new Date().toISOString();
      return throwOnError(await sb.from('clientes').update(update).eq('id', id));
    },
    async desativarCliente(id) {
      return this.atualizarCliente(id, { ativo: false });
    },

    // --- Templates ---
    async buscarTemplate(tipoDia) {
      const sb = getSupabase();
      const data = throwOnError(await sb.from('templates').select('mensagem').eq('tipo_dia', tipoDia).single());
      return data;
    },
    async listarTemplates() {
      const sb = getSupabase();
      return throwOnError(await sb.from('templates').select('*').order('id'));
    },
    async atualizarTemplate(tipoDia, mensagem) {
      const sb = getSupabase();
      return throwOnError(await sb.from('templates').update({
        mensagem,
        atualizado_em: new Date().toISOString(),
      }).eq('tipo_dia', tipoDia));
    },

    // --- Logs ---
    async registrarEnvio({ clienteId, clienteNome, canal, mensagem, status, erro }) {
      const sb = getSupabase();
      const agora = new Date();
      return throwOnError(await sb.from('log_envios').insert({
        data: agora.toISOString().split('T')[0],
        hora: agora.toTimeString().split(' ')[0],
        cliente_id: clienteId,
        cliente_nome: clienteNome,
        canal,
        mensagem,
        status,
        erro: erro || null,
      }));
    },
    async buscarLogs({ data, status, limite } = {}) {
      const sb = getSupabase();
      let query = sb.from('log_envios').select('*');
      if (data) query = query.eq('data', data);
      if (status) query = query.eq('status', status);
      query = query.order('id', { ascending: false });
      if (limite) query = query.limit(limite);
      return throwOnError(await query);
    },
    async resumoDiario(data) {
      const sb = getSupabase();
      if (!data) data = new Date().toISOString().split('T')[0];
      const logs = throwOnError(await sb.from('log_envios').select('status').eq('data', data));
      const total = logs.length;
      const sucesso = logs.filter(l => l.status === 'sucesso').length;
      const falha = logs.filter(l => l.status === 'falha').length;
      const falhas = throwOnError(await sb.from('log_envios').select('*').eq('data', data).eq('status', 'falha'));
      return {
        data,
        total,
        sucesso,
        falha,
        taxaSucesso: total > 0 ? ((sucesso / total) * 100).toFixed(1) + '%' : '0%',
        detalheFalhas: falhas,
      };
    },

    // --- Config ---
    async getConfig(chave) {
      const sb = getSupabase();
      const data = throwOnError(await sb.from('config').select('valor').eq('chave', chave).single());
      return data;
    },
    async setConfig(chave, valor) {
      const sb = getSupabase();
      return throwOnError(await sb.from('config').update({ valor }).eq('chave', chave));
    },

    // --- Contagem ---
    async contarClientes() {
      const sb = getSupabase();
      const { count, error } = await sb.from('clientes').select('*', { count: 'exact', head: true });
      if (error) throw new Error(error.message);
      return count;
    },
  };
}

// ─── Export ───────────────────────────────────────────────────────

function getProvider() {
  if (provider === 'supabase') return supabaseProvider();
  return sqliteProvider();
}

module.exports = { getProvider };
