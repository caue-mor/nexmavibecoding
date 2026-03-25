/**
 * Dashboard web para gerenciar clientes, templates e logs.
 * Uso: npm run dashboard
 */
require('dotenv').config();
const express = require('express');
const { getProvider } = require('./db-provider');
const { listarTodosClientes, criarCliente, atualizarCliente } = require('./clientes');
const { listarTemplates, atualizarTemplate } = require('./templates');
const { buscarLogs, resumoDiario } = require('./log');
const { executarDisparo } = require('./dispatcher');

async function startDashboard() {
  const db = getProvider();
  await db.initialize();
  console.log(`Banco inicializado (provider: ${db.name}).`);

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ==================== API ====================

  // --- Clientes ---
  app.get('/api/clientes', async (req, res) => {
    try {
      res.json(await listarTodosClientes());
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.post('/api/clientes', async (req, res) => {
    try {
      const result = await criarCliente(req.body);
      res.json({ id: result.id });
    } catch (err) {
      res.status(400).json({ erro: err.message });
    }
  });

  app.put('/api/clientes/:id', async (req, res) => {
    try {
      await atualizarCliente(parseInt(req.params.id), req.body);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ erro: err.message });
    }
  });

  // --- Templates ---
  app.get('/api/templates', async (req, res) => {
    try {
      res.json(await listarTemplates());
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.put('/api/templates/:tipoDia', async (req, res) => {
    try {
      await atualizarTemplate(req.params.tipoDia, req.body.mensagem);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ erro: err.message });
    }
  });

  // --- Logs ---
  app.get('/api/logs', async (req, res) => {
    try {
      res.json(await buscarLogs({
        data: req.query.data,
        status: req.query.status,
        limite: req.query.limite ? parseInt(req.query.limite) : 100,
      }));
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.get('/api/resumo', async (req, res) => {
    try {
      res.json(await resumoDiario(req.query.data));
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  // --- Controle ---
  app.post('/api/pausar', async (req, res) => {
    try {
      await db.setConfig('envios_pausados', 'true');
      res.json({ ok: true, status: 'pausado' });
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.post('/api/retomar', async (req, res) => {
    try {
      await db.setConfig('envios_pausados', 'false');
      res.json({ ok: true, status: 'ativo' });
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.get('/api/status', async (req, res) => {
    try {
      const pausado = await db.getConfig('envios_pausados');
      res.json({ pausado: pausado?.valor === 'true' });
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  app.post('/api/disparar', async (req, res) => {
    try {
      const resultado = await executarDisparo();
      res.json(resultado);
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  });

  // ==================== Frontend ====================

  app.get('/', (req, res) => {
    res.send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Painel de Comunicacao</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; color: #333; }
    .container { max-width: 1000px; margin: 0 auto; padding: 20px; }
    h1 { margin-bottom: 20px; color: #1a1a2e; }
    h2 { margin: 30px 0 15px; color: #16213e; border-bottom: 2px solid #0f3460; padding-bottom: 5px; }
    .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px; }
    .stat { text-align: center; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .stat .number { font-size: 2em; font-weight: bold; color: #0f3460; }
    .stat .label { color: #666; font-size: 0.9em; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; font-weight: 600; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; font-weight: 600; }
    .badge-success { background: #d4edda; color: #155724; }
    .badge-danger { background: #f8d7da; color: #721c24; }
    .badge-warning { background: #fff3cd; color: #856404; }
    .badge-info { background: #d1ecf1; color: #0c5460; }
    button { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.9em; margin: 2px; }
    .btn-primary { background: #0f3460; color: white; }
    .btn-danger { background: #dc3545; color: white; }
    .btn-success { background: #28a745; color: white; }
    .btn-warning { background: #ffc107; color: #333; }
    button:hover { opacity: 0.85; }
    input, select, textarea { padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9em; }
    .form-row { display: flex; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
    .form-row input, .form-row select { flex: 1; min-width: 120px; }
    .controls { display: flex; gap: 10px; margin-bottom: 20px; align-items: center; }
    .status-indicator { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 8px; }
    .status-ativo { background: #28a745; }
    .status-pausado { background: #dc3545; }
    #msg { padding: 10px; margin: 10px 0; border-radius: 4px; display: none; }
    textarea { width: 100%; min-height: 60px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Painel de Comunicacao Automatica</h1>

    <div class="controls">
      <span id="statusIndicator"><span class="status-indicator status-ativo"></span>Carregando...</span>
      <button class="btn-warning" onclick="pausar()">Pausar Envios</button>
      <button class="btn-success" onclick="retomar()">Retomar Envios</button>
      <button class="btn-primary" onclick="dispararAgora()">Disparar Agora</button>
    </div>

    <div id="msg"></div>

    <h2>Resumo de Hoje</h2>
    <div class="stats" id="stats">
      <div class="stat"><div class="number" id="statTotal">-</div><div class="label">Total</div></div>
      <div class="stat"><div class="number" id="statSucesso">-</div><div class="label">Sucesso</div></div>
      <div class="stat"><div class="number" id="statFalha">-</div><div class="label">Falhas</div></div>
      <div class="stat"><div class="number" id="statTaxa">-</div><div class="label">Taxa</div></div>
    </div>

    <h2>Templates de Mensagem</h2>
    <div id="templates" class="card">Carregando...</div>

    <h2>Clientes</h2>
    <div class="card">
      <div class="form-row">
        <input id="cNome" placeholder="Nome">
        <input id="cEmail" placeholder="Email">
        <input id="cTelefone" placeholder="Telefone">
        <select id="cCanal"><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option></select>
        <button class="btn-primary" onclick="addCliente()">Adicionar</button>
      </div>
    </div>
    <div class="card"><table><thead><tr><th>Nome</th><th>Email</th><th>Telefone</th><th>Canal</th><th>Status</th><th>Acoes</th></tr></thead><tbody id="clientesBody"></tbody></table></div>

    <h2>Logs Recentes</h2>
    <div class="card"><table><thead><tr><th>Data</th><th>Hora</th><th>Cliente</th><th>Canal</th><th>Status</th><th>Erro</th></tr></thead><tbody id="logsBody"></tbody></table></div>
  </div>

  <script>
    async function api(path, opts) {
      const r = await fetch('/api/' + path, opts);
      return r.json();
    }

    function showMsg(text, type) {
      const el = document.getElementById('msg');
      el.style.display = 'block';
      el.style.background = type === 'error' ? '#f8d7da' : '#d4edda';
      el.style.color = type === 'error' ? '#721c24' : '#155724';
      el.textContent = text;
      setTimeout(() => el.style.display = 'none', 3000);
    }

    async function loadStatus() {
      const s = await api('status');
      const el = document.getElementById('statusIndicator');
      el.innerHTML = s.pausado
        ? '<span class="status-indicator status-pausado"></span>PAUSADO'
        : '<span class="status-indicator status-ativo"></span>ATIVO';
    }

    async function loadResumo() {
      const r = await api('resumo');
      document.getElementById('statTotal').textContent = r.total;
      document.getElementById('statSucesso').textContent = r.sucesso;
      document.getElementById('statFalha').textContent = r.falha;
      document.getElementById('statTaxa').textContent = r.taxaSucesso;
    }

    async function loadTemplates() {
      const ts = await api('templates');
      const labels = { segunda: 'Segunda-feira', terca_quarta_quinta: 'Terca a Quinta', sexta: 'Sexta-feira' };
      document.getElementById('templates').innerHTML = ts.map(t =>
        '<div style="margin-bottom:15px"><strong>' + (labels[t.tipo_dia] || t.tipo_dia) + '</strong><br>' +
        '<textarea id="tmpl_' + t.tipo_dia + '">' + t.mensagem + '</textarea>' +
        '<button class="btn-primary" onclick="saveTemplate(\\'' + t.tipo_dia + '\\')">Salvar</button></div>'
      ).join('');
    }

    async function saveTemplate(tipo) {
      const msg = document.getElementById('tmpl_' + tipo).value;
      await api('templates/' + tipo, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mensagem: msg }) });
      showMsg('Template atualizado!');
    }

    async function loadClientes() {
      const cs = await api('clientes');
      document.getElementById('clientesBody').innerHTML = cs.map(c =>
        '<tr><td>' + c.nome + '</td><td>' + (c.email || '-') + '</td><td>' + (c.telefone || '-') + '</td>' +
        '<td>' + c.canal + '</td>' +
        '<td>' + (c.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-danger">Inativo</span>') + '</td>' +
        '<td><button class="' + (c.ativo ? 'btn-danger' : 'btn-success') + '" onclick="toggleCliente(' + c.id + ',' + c.ativo + ')">' + (c.ativo ? 'Desativar' : 'Ativar') + '</button></td></tr>'
      ).join('');
    }

    async function addCliente() {
      const body = {
        nome: document.getElementById('cNome').value,
        email: document.getElementById('cEmail').value,
        telefone: document.getElementById('cTelefone').value,
        canal: document.getElementById('cCanal').value,
      };
      if (!body.nome) return showMsg('Nome obrigatorio', 'error');
      await api('clientes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      document.getElementById('cNome').value = '';
      document.getElementById('cEmail').value = '';
      document.getElementById('cTelefone').value = '';
      showMsg('Cliente adicionado!');
      loadClientes();
    }

    async function toggleCliente(id, ativo) {
      await api('clientes/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: ativo ? 0 : 1 }) });
      loadClientes();
    }

    async function loadLogs() {
      const logs = await api('logs?limite=50');
      document.getElementById('logsBody').innerHTML = logs.map(l =>
        '<tr><td>' + l.data + '</td><td>' + l.hora + '</td><td>' + l.cliente_nome + '</td>' +
        '<td>' + l.canal + '</td>' +
        '<td><span class="badge ' + (l.status === 'sucesso' ? 'badge-success' : 'badge-danger') + '">' + l.status + '</span></td>' +
        '<td>' + (l.erro || '-') + '</td></tr>'
      ).join('') || '<tr><td colspan="6" style="text-align:center;color:#999">Nenhum log ainda</td></tr>';
    }

    async function pausar() { await api('pausar', { method: 'POST' }); showMsg('Envios pausados'); loadStatus(); }
    async function retomar() { await api('retomar', { method: 'POST' }); showMsg('Envios retomados'); loadStatus(); }
    async function dispararAgora() {
      showMsg('Disparando...');
      const r = await api('disparar', { method: 'POST' });
      showMsg('Disparo concluido: ' + (r.enviados || 0) + ' enviados, ' + (r.falhas || 0) + ' falhas');
      loadResumo();
      loadLogs();
    }

    // Carregar tudo
    loadStatus(); loadResumo(); loadTemplates(); loadClientes(); loadLogs();
  </script>
</body>
</html>`);
  });

  const PORT = process.env.DASHBOARD_PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Dashboard rodando em http://localhost:${PORT}`);
  });
}

startDashboard().catch(err => {
  console.error('Erro ao iniciar dashboard:', err.message);
  process.exit(1);
});
