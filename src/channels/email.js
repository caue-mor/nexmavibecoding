const nodemailer = require('nodemailer');

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

async function enviarEmail(cliente, mensagem) {
  if (!cliente.email) {
    throw new Error(`Cliente ${cliente.nome} não tem email cadastrado`);
  }

  const transport = getTransporter();

  await transport.sendMail({
    from: `"${process.env.EMAIL_FROM_NAME || 'Equipe'}" <${process.env.EMAIL_FROM}>`,
    to: cliente.email,
    subject: 'Bom dia!',
    text: mensagem,
  });

  return { success: true };
}

module.exports = { enviarEmail };
