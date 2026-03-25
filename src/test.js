/**
 * Testes basicos para validar a logica de negocio.
 * Uso: npm test
 *
 * Nota: testes sempre rodam contra SQLite local para simplicidade.
 */
// Forçar SQLite para testes
process.env.DB_PROVIDER = 'sqlite';

require('dotenv').config();
const { getProvider } = require('./db-provider');
const { getTipoDia, isDiaUtil, montarMensagem } = require('./templates');
const { criarCliente, listarClientesAtivos } = require('./clientes');
const { registrarEnvio, resumoDiario } = require('./log');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}`);
    failed++;
  }
}

async function runTests() {
  console.log('Inicializando banco de testes...\n');

  const db = getProvider();
  await db.initialize();

  console.log('=== Teste: getTipoDia ===');
  assert(getTipoDia(0) === null, 'Domingo retorna null');
  assert(getTipoDia(1) === 'segunda', 'Segunda retorna "segunda"');
  assert(getTipoDia(2) === 'terca_quarta_quinta', 'Terca retorna "terca_quarta_quinta"');
  assert(getTipoDia(3) === 'terca_quarta_quinta', 'Quarta retorna "terca_quarta_quinta"');
  assert(getTipoDia(4) === 'terca_quarta_quinta', 'Quinta retorna "terca_quarta_quinta"');
  assert(getTipoDia(5) === 'sexta', 'Sexta retorna "sexta"');
  assert(getTipoDia(6) === null, 'Sabado retorna null');

  console.log('\n=== Teste: isDiaUtil ===');
  assert(isDiaUtil(0) === false, 'Domingo nao e dia util');
  assert(isDiaUtil(1) === true, 'Segunda e dia util');
  assert(isDiaUtil(2) === true, 'Terca e dia util');
  assert(isDiaUtil(3) === true, 'Quarta e dia util');
  assert(isDiaUtil(4) === true, 'Quinta e dia util');
  assert(isDiaUtil(5) === true, 'Sexta e dia util');
  assert(isDiaUtil(6) === false, 'Sabado nao e dia util');

  console.log('\n=== Teste: Banco de dados e Templates ===');
  const templates = await db.listarTemplates();
  assert(templates.length === 3, '3 templates criados');

  const templateSegunda = await db.buscarTemplate('segunda');
  assert(templateSegunda.mensagem.includes('{nome}'), 'Template segunda contem {nome}');

  console.log('\n=== Teste: montarMensagem ===');
  const clienteFake = { nome: 'Teste Silva' };
  const msg = await montarMensagem('segunda', clienteFake);
  assert(msg.includes('Teste Silva'), 'Mensagem contem nome do cliente');
  assert(!msg.includes('{nome}'), 'Placeholder {nome} foi substituido');

  console.log('\n=== Teste: Clientes ===');
  await criarCliente({ nome: 'Cliente Teste', email: 'teste@teste.com', canal: 'email' });
  const ativos = await listarClientesAtivos();
  assert(ativos.length >= 1, 'Pelo menos 1 cliente ativo');
  assert(ativos.some(c => c.nome === 'Cliente Teste'), 'Cliente Teste encontrado');

  console.log('\n=== Teste: Log de envios ===');
  await registrarEnvio({
    clienteId: ativos[0].id,
    clienteNome: ativos[0].nome,
    canal: 'email',
    mensagem: 'Teste de log',
    status: 'sucesso',
  });
  const resumo = await resumoDiario();
  assert(resumo.total >= 1, 'Log registrado com sucesso');
  assert(resumo.sucesso >= 1, 'Log de sucesso contabilizado');

  console.log(`\n${'='.repeat(40)}`);
  console.log(`Resultado: ${passed} passou, ${failed} falhou`);
  console.log('='.repeat(40));

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Erro nos testes:', err);
  process.exit(1);
});
