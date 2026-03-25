const { getProvider } = require('./db-provider');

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
async function montarMensagem(tipoDia, cliente) {
  const row = await getProvider().buscarTemplate(tipoDia);

  if (!row) {
    throw new Error(`Template não encontrado para tipo_dia: ${tipoDia}`);
  }

  return row.mensagem.replace(/\{nome\}/g, cliente.nome);
}

/**
 * Retorna todos os templates
 */
async function listarTemplates() {
  return getProvider().listarTemplates();
}

/**
 * Atualiza um template
 */
async function atualizarTemplate(tipoDia, mensagem) {
  return getProvider().atualizarTemplate(tipoDia, mensagem);
}

module.exports = { getTipoDia, isDiaUtil, montarMensagem, listarTemplates, atualizarTemplate };
