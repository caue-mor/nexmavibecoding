const { getProvider } = require('./db-provider');

async function listarClientesAtivos() {
  return getProvider().listarClientesAtivos();
}

async function listarTodosClientes() {
  return getProvider().listarTodosClientes();
}

async function buscarCliente(id) {
  return getProvider().buscarCliente(id);
}

async function criarCliente({ nome, telefone, email, canal, responsavel }) {
  return getProvider().criarCliente({ nome, telefone, email, canal, responsavel });
}

async function atualizarCliente(id, campos) {
  return getProvider().atualizarCliente(id, campos);
}

async function desativarCliente(id) {
  return getProvider().desativarCliente(id);
}

module.exports = {
  listarClientesAtivos,
  listarTodosClientes,
  buscarCliente,
  criarCliente,
  atualizarCliente,
  desativarCliente,
};
