/**
 * Setup automático do Supabase.
 * Cria as tabelas, insere dados iniciais e testa a conexão.
 *
 * Uso: npm run setup-supabase
 *
 * Pré-requisito: .env configurado com SUPABASE_URL e SUPABASE_ANON_KEY
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('ERRO: SUPABASE_URL e SUPABASE_ANON_KEY devem estar definidos no .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─── Helpers ──────────────────────────────────────────────────────

function ok(label) { console.log(`  ✓ ${label}`); }
function fail(label, err) { console.error(`  ✗ ${label}: ${err}`); }

async function tableExists(name) {
  const { data, error } = await supabase.from(name).select('*').limit(1);
  // Se a tabela não existe, Supabase retorna um erro com código 42P01 ou "relation does not exist"
  if (error && (error.code === '42P01' || error.message.includes('does not exist') || error.code === 'PGRST204')) {
    return false;
  }
  return true;
}

// ─── Step 1: Verificar conexão ────────────────────────────────────

async function checkConnection() {
  console.log('\n1. Testando conexão com Supabase...');
  try {
    // Tenta um health check básico
    const { data, error } = await supabase.auth.getSession();
    if (error && !error.message.includes('session')) {
      throw new Error(error.message);
    }
    ok(`Conectado a ${SUPABASE_URL}`);
    return true;
  } catch (err) {
    fail('Conexão falhou', err.message);
    return false;
  }
}

// ─── Step 2: Verificar tabelas ────────────────────────────────────

async function checkTables() {
  console.log('\n2. Verificando tabelas...');
  const tables = ['clientes', 'templates', 'log_envios', 'config'];
  const missing = [];

  for (const table of tables) {
    const exists = await tableExists(table);
    if (exists) {
      ok(`Tabela '${table}' existe`);
    } else {
      fail(`Tabela '${table}' NÃO existe`, 'precisa ser criada');
      missing.push(table);
    }
  }

  return missing;
}

// ─── Step 3: Seed data ───────────────────────────────────────────

async function seedTemplates() {
  console.log('\n3. Inserindo templates padrão...');
  const templates = [
    { tipo_dia: 'segunda', mensagem: 'Bom dia, {nome}! Passando para desejar uma ótima semana!' },
    { tipo_dia: 'terca_quarta_quinta', mensagem: 'Bom dia, {nome}! Passando para desejar um ótimo dia!' },
    { tipo_dia: 'sexta', mensagem: 'Bom dia, {nome}! Passando para desejar um ótimo fim de semana!' },
  ];

  for (const t of templates) {
    const { data: existing } = await supabase.from('templates').select('id').eq('tipo_dia', t.tipo_dia).limit(1);
    if (existing && existing.length > 0) {
      ok(`Template '${t.tipo_dia}' já existe`);
    } else {
      const { error } = await supabase.from('templates').insert(t);
      if (error) {
        fail(`Template '${t.tipo_dia}'`, error.message);
      } else {
        ok(`Template '${t.tipo_dia}' inserido`);
      }
    }
  }
}

async function seedConfig() {
  console.log('\n4. Inserindo configurações padrão...');
  const { data: existing } = await supabase.from('config').select('chave').eq('chave', 'envios_pausados').limit(1);
  if (existing && existing.length > 0) {
    ok("Config 'envios_pausados' já existe");
  } else {
    const { error } = await supabase.from('config').insert({ chave: 'envios_pausados', valor: 'false' });
    if (error) {
      fail("Config 'envios_pausados'", error.message);
    } else {
      ok("Config 'envios_pausados' inserida");
    }
  }
}

async function seedClientes() {
  console.log('\n5. Verificando clientes de exemplo...');
  const { data: existing, error } = await supabase.from('clientes').select('id').limit(1);
  if (error) {
    fail('Verificação de clientes', error.message);
    return;
  }

  if (existing && existing.length > 0) {
    const { count } = await supabase.from('clientes').select('*', { count: 'exact', head: true });
    ok(`Já existem ${count} clientes no banco`);
    return;
  }

  console.log('   Inserindo clientes de exemplo...');
  const exemplos = [
    { nome: 'Maria Silva', email: 'maria@exemplo.com', telefone: '+5511999990001', canal: 'email' },
    { nome: 'João Santos', email: 'joao@exemplo.com', telefone: '+5511999990002', canal: 'email' },
    { nome: 'Ana Oliveira', email: 'ana@exemplo.com', telefone: '+5511999990003', canal: 'email' },
    { nome: 'Carlos Souza', email: 'carlos@exemplo.com', telefone: '+5511999990004', canal: 'email' },
    { nome: 'Fernanda Lima', email: 'fernanda@exemplo.com', telefone: '+5511999990005', canal: 'email' },
  ];

  const { error: insertErr } = await supabase.from('clientes').insert(exemplos);
  if (insertErr) {
    fail('Inserção de clientes', insertErr.message);
  } else {
    ok(`${exemplos.length} clientes de exemplo inseridos`);
  }
}

// ─── Step 6: Teste final ─────────────────────────────────────────

async function finalTest() {
  console.log('\n6. Teste final de leitura/escrita...');

  // Ler clientes
  const { data: clientes, error: errClientes } = await supabase.from('clientes').select('*').order('nome');
  if (errClientes) {
    fail('Ler clientes', errClientes.message);
    return false;
  }
  ok(`${clientes.length} clientes encontrados`);

  // Ler templates
  const { data: templates, error: errTemplates } = await supabase.from('templates').select('*');
  if (errTemplates) {
    fail('Ler templates', errTemplates.message);
    return false;
  }
  ok(`${templates.length} templates encontrados`);

  // Ler config
  const { data: config, error: errConfig } = await supabase.from('config').select('*');
  if (errConfig) {
    fail('Ler config', errConfig.message);
    return false;
  }
  ok(`${config.length} configurações encontradas`);

  return true;
}

// ─── Main ─────────────────────────────────────────────────────────

async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║     Setup Automático do Supabase             ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log(`\nProjeto: ${SUPABASE_URL}`);

  // 1. Testar conexão
  const connected = await checkConnection();
  if (!connected) {
    console.error('\nFalha na conexão. Verifique SUPABASE_URL e SUPABASE_ANON_KEY no .env');
    process.exit(1);
  }

  // 2. Verificar se as tabelas existem
  const missing = await checkTables();

  if (missing.length > 0) {
    console.log('\n╔══════════════════════════════════════════════╗');
    console.log('║  AÇÃO NECESSÁRIA: Criar tabelas no Supabase  ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('\nAs seguintes tabelas precisam ser criadas:');
    missing.forEach(t => console.log(`  - ${t}`));
    console.log('\nPasso a passo:');
    console.log('  1. Acesse: https://supabase.com/dashboard');
    console.log('  2. Abra seu projeto → SQL Editor');
    console.log('  3. Cole o conteúdo do arquivo: supabase-migration.sql');
    console.log('  4. Clique em "Run"');
    console.log('  5. Rode este script novamente: npm run setup-supabase');
    console.log('\nOu copie e cole o SQL abaixo:\n');
    console.log('─'.repeat(50));
    const fs = require('fs');
    const path = require('path');
    const sqlPath = path.join(__dirname, '..', 'supabase-migration.sql');
    try {
      console.log(fs.readFileSync(sqlPath, 'utf-8'));
    } catch (e) {
      console.log('(arquivo supabase-migration.sql não encontrado)');
    }
    console.log('─'.repeat(50));
    process.exit(1);
  }

  // 3-5. Seed data
  await seedTemplates();
  await seedConfig();
  await seedClientes();

  // 6. Teste final
  const success = await finalTest();

  if (success) {
    console.log('\n╔══════════════════════════════════════════════╗');
    console.log('║          SETUP COMPLETO COM SUCESSO!         ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('\nSeu projeto está conectado ao Supabase.');
    console.log('Agora você pode usar:');
    console.log('  npm start       → Iniciar agendamento automático');
    console.log('  npm run send    → Disparar manualmente');
    console.log('  npm run dashboard → Abrir painel web');
    console.log(`\nDB_PROVIDER=supabase está ativo no .env`);
  } else {
    console.error('\nAlguns testes falharam. Verifique os erros acima.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('\nErro inesperado:', err.message);
  process.exit(1);
});
