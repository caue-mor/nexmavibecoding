const { getDb } = require('./db');

function registrarEnvio({ clienteId, clienteNome, canal, mensagem, status, erro }) {
  const db = getDb();
  const agora = new Date();
  const data = agora.toISOString().split('T')[0];
  const hora = agora.toTimeString().split(' ')[0];

  return db.prepare(
    `INSERT INTO log_envios (data, hora, cliente_id, cliente_nome, canal, mensagem, status, erro)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(data, hora, clienteId, clienteNome, canal, mensagem, status, erro || null);
}

function buscarLogs({ data, status, limite } = {}) {
  const db = getDb();
  let sql = 'SELECT * FROM log_envios WHERE 1=1';
  const params = [];

  if (data) {
    sql += ' AND data = ?';
    params.push(data);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }

  sql += ' ORDER BY id DESC';

  if (limite) {
    sql += ' LIMIT ?';
    params.push(limite);
  }

  return db.prepare(sql).all(...params);
}

function resumoDiario(data) {
  const db = getDb();
  if (!data) {
    data = new Date().toISOString().split('T')[0];
  }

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
}

module.exports = { registrarEnvio, buscarLogs, resumoDiario };
