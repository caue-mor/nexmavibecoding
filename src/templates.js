const { getDb } = require('./db');

/**
 * Retorna o tipo de template baseado no dia da semana.
 * 0 = domingo, 1 = segunda, ..., 6 = sábado
 */
function getTipoDia(dayOfWeek) {
  switch (dayOfWeek) {
    case 1: return 'segunda';
    case 2:
    case 3:
    case 4: return 'terca_quarta_quinta';
    case 5: return 'sexta';
    default: return null; // sábado e domingo
  }
}

/**
 * Verifica se hoje é dia útil (segunda a sexta)
 */
function isDiaUtil(dayOfWeek) {
  return dayOfWeek >= 1 && dayOfWeek <= 5;
}

/**
 * Busca o template do banco e substitui variáveis
 */
function montarMensagem(tipoDia, cliente) {
  const db = getDb();
  const row = db.prepare('SELECT mensagem FROM templates WHERE tipo_dia = ?').get(tipoDia);

  if (!row) {
    throw new Error(`Template não encontrado para tipo_dia: ${tipoDia}`);
  }

  return row.mensagem.replace(/\{nome\}/g, cliente.nome);
}

/**
 * Retorna todos os templates
 */
function listarTemplates() {
  const db = getDb();
  return db.prepare('SELECT * FROM templates ORDER BY id').all();
}

/**
 * Atualiza um template
 */
function atualizarTemplate(tipoDia, mensagem) {
  const db = getDb();
  return db.prepare(
    "UPDATE templates SET mensagem = ?, atualizado_em = datetime('now', 'localtime') WHERE tipo_dia = ?"
  ).run(mensagem, tipoDia);
}

module.exports = { getTipoDia, isDiaUtil, montarMensagem, listarTemplates, atualizarTemplate };
