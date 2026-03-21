const { getDb } = require('./db');

function listarClientesAtivos() {
  const db = getDb();
  return db.prepare(
    'SELECT * FROM clientes WHERE ativo = 1 AND aceita_mensagem = 1 ORDER BY nome'
  ).all();
}

function listarTodosClientes() {
  const db = getDb();
  return db.prepare('SELECT * FROM clientes ORDER BY nome').all();
}

function buscarCliente(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM clientes WHERE id = ?').get(id);
}

function criarCliente({ nome, telefone, email, canal, responsavel }) {
  const db = getDb();
  return db.prepare(
    `INSERT INTO clientes (nome, telefone, email, canal, responsavel)
     VALUES (?, ?, ?, ?, ?)`
  ).run(nome, telefone || null, email || null, canal || 'email', responsavel || null);
}

function atualizarCliente(id, campos) {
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

  return db.prepare(
    `UPDATE clientes SET ${sets.join(', ')} WHERE id = ?`
  ).run(...values);
}

function desativarCliente(id) {
  return atualizarCliente(id, { ativo: 0 });
}

module.exports = {
  listarClientesAtivos,
  listarTodosClientes,
  buscarCliente,
  criarCliente,
  atualizarCliente,
  desativarCliente,
};
