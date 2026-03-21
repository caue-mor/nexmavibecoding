const { enviarEmail } = require('./channels/email');
const { enviarWhatsApp } = require('./channels/whatsapp');
const { enviarSMS } = require('./channels/sms');

/**
 * Envia mensagem para um cliente pelo canal configurado
 */
async function enviarMensagem(cliente, mensagem) {
  const canal = cliente.canal || process.env.DEFAULT_CHANNEL || 'email';

  switch (canal) {
    case 'email':
      return enviarEmail(cliente, mensagem);
    case 'whatsapp':
      return enviarWhatsApp(cliente, mensagem);
    case 'sms':
      return enviarSMS(cliente, mensagem);
    default:
      throw new Error(`Canal desconhecido: ${canal}`);
  }
}

module.exports = { enviarMensagem };
