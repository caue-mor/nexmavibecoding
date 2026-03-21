const https = require('https');
const http = require('http');
const { URL } = require('url');

async function enviarWhatsApp(cliente, mensagem) {
  if (!cliente.telefone) {
    throw new Error(`Cliente ${cliente.nome} não tem telefone cadastrado`);
  }

  const apiUrl = process.env.WHATSAPP_API_URL;
  const token = process.env.WHATSAPP_API_TOKEN;

  if (!apiUrl || !token) {
    throw new Error('WhatsApp API não configurada. Preencha WHATSAPP_API_URL e WHATSAPP_API_TOKEN no .env');
  }

  const telefone = cliente.telefone.replace(/\D/g, '');

  const body = JSON.stringify({
    messaging_product: 'whatsapp',
    to: telefone,
    type: 'text',
    text: { body: mensagem },
  });

  const url = new URL(apiUrl);
  const client = url.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const req = client.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true });
        } else {
          reject(new Error(`WhatsApp API erro ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

module.exports = { enviarWhatsApp };
