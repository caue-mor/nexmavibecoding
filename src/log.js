const { getProvider } = require('./db-provider');

async function registrarEnvio({ clienteId, clienteNome, canal, mensagem, status, erro }) {
  return getProvider().registrarEnvio({ clienteId, clienteNome, canal, mensagem, status, erro });
}

async function buscarLogs({ data, status, limite } = {}) {
  return getProvider().buscarLogs({ data, status, limite });
}

async function resumoDiario(data) {
  return getProvider().resumoDiario(data);
}

module.exports = { registrarEnvio, buscarLogs, resumoDiario };
