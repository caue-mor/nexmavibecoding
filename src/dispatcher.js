const { listarClientesAtivos } = require('./clientes');
const { getTipoDia, isDiaUtil, montarMensagem } = require('./templates');
const { enviarMensagem } = require('./sender');
const { registrarEnvio, resumoDiario } = require('./log');
const { getDb } = require('./db');

/**
 * Executa o disparo de mensagens para todos os clientes ativos.
 * Retorna o resumo do envio.
 */
async function executarDisparo() {
  const agora = new Date();
  const diaSemana = agora.getDay();

  console.log(`[${agora.toISOString()}] Iniciando disparo...`);

  // Verificar se é dia útil
  if (!isDiaUtil(diaSemana)) {
    console.log('Hoje não é dia útil. Nenhum envio realizado.');
    return { enviados: 0, motivo: 'fim de semana' };
  }

  // Verificar se envios estão pausados
  const db = getDb();
  const pausado = db.prepare("SELECT valor FROM config WHERE chave = 'envios_pausados'").get();
  if (pausado && pausado.valor === 'true') {
    console.log('Envios estão PAUSADOS. Nenhum envio realizado.');
    return { enviados: 0, motivo: 'pausado' };
  }

  // Identificar tipo de dia e template
  const tipoDia = getTipoDia(diaSemana);
  console.log(`Dia da semana: ${diaSemana} → tipo: ${tipoDia}`);

  // Buscar clientes ativos
  const clientes = listarClientesAtivos();
  console.log(`Clientes ativos encontrados: ${clientes.length}`);

  if (clientes.length === 0) {
    console.log('Nenhum cliente ativo encontrado.');
    return { enviados: 0, motivo: 'sem clientes' };
  }

  let sucessos = 0;
  let falhas = 0;

  // Enviar para cada cliente
  for (const cliente of clientes) {
    const mensagem = montarMensagem(tipoDia, cliente);

    try {
      await enviarMensagem(cliente, mensagem);

      registrarEnvio({
        clienteId: cliente.id,
        clienteNome: cliente.nome,
        canal: cliente.canal,
        mensagem,
        status: 'sucesso',
      });

      sucessos++;
      console.log(`  ✓ ${cliente.nome} (${cliente.canal})`);
    } catch (err) {
      registrarEnvio({
        clienteId: cliente.id,
        clienteNome: cliente.nome,
        canal: cliente.canal,
        mensagem,
        status: 'falha',
        erro: err.message,
      });

      falhas++;
      console.error(`  ✗ ${cliente.nome}: ${err.message}`);
    }
  }

  const resumo = resumoDiario();
  console.log(`\nResumo: ${sucessos} enviados, ${falhas} falhas (${resumo.taxaSucesso} sucesso)`);

  return { enviados: sucessos, falhas, resumo };
}

module.exports = { executarDisparo };
