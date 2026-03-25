const { listarClientesAtivos } = require('./clientes');
const { getTipoDia, isDiaUtil, montarMensagem } = require('./templates');
const { enviarMensagem } = require('./sender');
const { registrarEnvio, resumoDiario } = require('./log');
const { getProvider } = require('./db-provider');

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
  const db = getProvider();
  const pausado = await db.getConfig('envios_pausados');
  if (pausado && pausado.valor === 'true') {
    console.log('Envios estão PAUSADOS. Nenhum envio realizado.');
    return { enviados: 0, motivo: 'pausado' };
  }

  // Identificar tipo de dia e template
  const tipoDia = getTipoDia(diaSemana);
  console.log(`Dia da semana: ${diaSemana} → tipo: ${tipoDia}`);

  // Buscar clientes ativos
  const clientes = await listarClientesAtivos();
  console.log(`Clientes ativos encontrados: ${clientes.length}`);

  if (clientes.length === 0) {
    console.log('Nenhum cliente ativo encontrado.');
    return { enviados: 0, motivo: 'sem clientes' };
  }

  let sucessos = 0;
  let falhas = 0;

  // Enviar para cada cliente
  for (const cliente of clientes) {
    const mensagem = await montarMensagem(tipoDia, cliente);

    try {
      await enviarMensagem(cliente, mensagem);

      await registrarEnvio({
        clienteId: cliente.id,
        clienteNome: cliente.nome,
        canal: cliente.canal,
        mensagem,
        status: 'sucesso',
      });

      sucessos++;
      console.log(`  ✓ ${cliente.nome} (${cliente.canal})`);
    } catch (err) {
      await registrarEnvio({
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

  const resumo = await resumoDiario();
  console.log(`\nResumo: ${sucessos} enviados, ${falhas} falhas (${resumo.taxaSucesso} sucesso)`);

  return { enviados: sucessos, falhas, resumo };
}

module.exports = { executarDisparo };
