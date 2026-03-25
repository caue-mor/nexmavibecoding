/**
 * Inicializa o banco de dados e opcionalmente insere clientes de exemplo.
 * Uso: npm run init-db
 */
require('dotenv').config();
const { getProvider } = require('./db-provider');
const { criarCliente } = require('./clientes');

async function main() {
  const db = getProvider();
  await db.initialize();
  console.log(`Banco de dados inicializado (provider: ${db.name}).`);

  // Verificar se já existem clientes
  const count = await db.contarClientes();

  if (count === 0) {
    console.log('\nInserindo clientes de exemplo...');

    const exemplos = [
      { nome: 'Maria Silva', email: 'maria@exemplo.com', telefone: '+5511999990001', canal: 'email' },
      { nome: 'João Santos', email: 'joao@exemplo.com', telefone: '+5511999990002', canal: 'email' },
      { nome: 'Ana Oliveira', email: 'ana@exemplo.com', telefone: '+5511999990003', canal: 'email' },
      { nome: 'Carlos Souza', email: 'carlos@exemplo.com', telefone: '+5511999990004', canal: 'email' },
      { nome: 'Fernanda Lima', email: 'fernanda@exemplo.com', telefone: '+5511999990005', canal: 'email' },
    ];

    for (const cliente of exemplos) {
      await criarCliente(cliente);
      console.log(`  + ${cliente.nome}`);
    }

    console.log(`\n${exemplos.length} clientes de exemplo inseridos.`);
  } else {
    console.log(`\nJá existem ${count} clientes no banco.`);
  }

  console.log('\nPronto! Use "npm start" para iniciar o agendamento.');
}

main().catch(err => {
  console.error('Erro ao inicializar:', err.message);
  process.exit(1);
});
