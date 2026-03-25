require('dotenv').config();
const cron = require('node-cron');
const { getProvider } = require('./db-provider');
const { executarDisparo } = require('./dispatcher');

async function main() {
  // Inicializar banco de dados
  const db = getProvider();
  await db.initialize();
  console.log(`Banco de dados inicializado (provider: ${db.name}).`);

  // Agendar envio diário
  const schedule = process.env.CRON_SCHEDULE || '0 8 * * 1-5';
  console.log(`Agendamento configurado: ${schedule}`);
  console.log('Aguardando próximo horário de disparo...\n');

  cron.schedule(schedule, async () => {
    console.log('='.repeat(50));
    try {
      await executarDisparo();
    } catch (err) {
      console.error('Erro no disparo:', err.message);
    }
    console.log('='.repeat(50) + '\n');
  }, {
    timezone: process.env.TZ || 'America/Sao_Paulo',
  });

  // Manter processo rodando
  process.on('SIGINT', () => {
    console.log('\nEncerrando...');
    process.exit(0);
  });
}

main().catch(err => {
  console.error('Erro ao iniciar:', err.message);
  process.exit(1);
});
