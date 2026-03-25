/**
 * Executa o disparo manualmente (sem esperar o cron).
 * Uso: npm run send
 */
require('dotenv').config();
const { getProvider } = require('./db-provider');
const { executarDisparo } = require('./dispatcher');

async function main() {
  const db = getProvider();
  await db.initialize();
  console.log(`Usando provider: ${db.name}\n`);
  console.log('Executando disparo manual...\n');

  const resultado = await executarDisparo();

  console.log('\nResultado:', JSON.stringify(resultado, null, 2));
  process.exit(0);
}

main().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
