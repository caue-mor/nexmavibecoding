const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'communication.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      telefone TEXT,
      email TEXT,
      canal TEXT NOT NULL DEFAULT 'email',
      ativo INTEGER NOT NULL DEFAULT 1,
      aceita_mensagem INTEGER NOT NULL DEFAULT 1,
      responsavel TEXT,
      criado_em TEXT DEFAULT (datetime('now', 'localtime')),
      atualizado_em TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo_dia TEXT NOT NULL UNIQUE,
      mensagem TEXT NOT NULL,
      atualizado_em TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS log_envios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      data TEXT NOT NULL,
      hora TEXT NOT NULL,
      cliente_id INTEGER NOT NULL,
      cliente_nome TEXT NOT NULL,
      canal TEXT NOT NULL,
      mensagem TEXT NOT NULL,
      status TEXT NOT NULL,
      erro TEXT,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    );

    CREATE TABLE IF NOT EXISTS config (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );
  `);

  // Inserir templates padrão se não existirem
  const insertTemplate = db.prepare(`
    INSERT OR IGNORE INTO templates (tipo_dia, mensagem) VALUES (?, ?)
  `);

  insertTemplate.run('segunda', 'Bom dia, {nome}! Passando para desejar uma ótima semana!');
  insertTemplate.run('terca_quarta_quinta', 'Bom dia, {nome}! Passando para desejar um ótimo dia!');
  insertTemplate.run('sexta', 'Bom dia, {nome}! Passando para desejar um ótimo fim de semana!');

  // Config padrão
  const insertConfig = db.prepare(`
    INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)
  `);
  insertConfig.run('envios_pausados', 'false');

  return db;
}

module.exports = { getDb, initializeDatabase };
