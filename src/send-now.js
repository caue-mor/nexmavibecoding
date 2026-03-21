/**
 * Executa o disparo manualmente (sem esperar o cron).
 * Uso: npm run send
 */
require('dotenv').config();
const { initializeDatabase } = require('./db');
const { executarDisparo } = require('./dispatcher');

async function main() {
  initializeDatabase();
  console.log('Executando disparo manual...\n');

  const resultado = await executarDisparo();

  console.log('\nResultado:', JSON.stringify(resultado, null, 2));
  process.exit(0);
}

main().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
