require('dotenv').config();
const cron = require('node-cron');
const { initializeDatabase } = require('./db');
const { executarDisparo } = require('./dispatcher');

// Inicializar banco de dados
initializeDatabase();
console.log('Banco de dados inicializado.');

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
