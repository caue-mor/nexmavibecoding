/**
 * Testes basicos para validar a logica de negocio.
 * Uso: npm test
 */
require('dotenv').config();
const { initializeDatabase, getDb } = require('./db');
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

// Usar banco em memória para testes
const Database = require('better-sqlite3');
const path = require('path');

console.log('Inicializando banco de testes...\n');

// Override DB path para testes (usa arquivo temporário)
const testDbPath = path.join(__dirname, '..', 'data', 'test_communication.db');
const fs = require('fs');
try { fs.unlinkSync(testDbPath); } catch (e) { /* ok */ }

// Precisamos re-configurar o módulo db para o teste
// Por simplicidade, vamos testar as funções puras diretamente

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
initializeDatabase();
const db = getDb();

const templates = db.prepare('SELECT * FROM templates').all();
assert(templates.length === 3, '3 templates criados');

const templateSegunda = db.prepare("SELECT mensagem FROM templates WHERE tipo_dia = 'segunda'").get();
assert(templateSegunda.mensagem.includes('{nome}'), 'Template segunda contem {nome}');

console.log('\n=== Teste: montarMensagem ===');
const clienteFake = { nome: 'Teste Silva' };
const msg = montarMensagem('segunda', clienteFake);
assert(msg.includes('Teste Silva'), 'Mensagem contem nome do cliente');
assert(!msg.includes('{nome}'), 'Placeholder {nome} foi substituido');

console.log('\n=== Teste: Clientes ===');
criarCliente({ nome: 'Cliente Teste', email: 'teste@teste.com', canal: 'email' });
const ativos = listarClientesAtivos();
assert(ativos.length >= 1, 'Pelo menos 1 cliente ativo');
assert(ativos.some(c => c.nome === 'Cliente Teste'), 'Cliente Teste encontrado');

console.log('\n=== Teste: Log de envios ===');
registrarEnvio({
  clienteId: ativos[0].id,
  clienteNome: ativos[0].nome,
  canal: 'email',
  mensagem: 'Teste de log',
  status: 'sucesso',
});
const resumo = resumoDiario();
assert(resumo.total >= 1, 'Log registrado com sucesso');
assert(resumo.sucesso >= 1, 'Log de sucesso contabilizado');

console.log(`\n${'='.repeat(40)}`);
console.log(`Resultado: ${passed} passou, ${failed} falhou`);
console.log('='.repeat(40));

process.exit(failed > 0 ? 1 : 0);
