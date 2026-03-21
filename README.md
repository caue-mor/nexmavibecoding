# Automacao de Comunicacao com Clientes

Sistema automatico de envio de mensagens diarias para clientes, com variacao por dia da semana.

## Regras de negocio

| Dia | Mensagem |
|-----|----------|
| Segunda | "Ótima semana!" |
| Terça a Quinta | "Ótimo dia!" |
| Sexta | "Ótimo fim de semana!" |
| Sábado/Domingo | Não envia |

- Envia apenas para clientes **ativos** com **aceita_mensagem = true**
- Mensagens personalizadas com o nome do cliente
- Suporte a **Email**, **WhatsApp** e **SMS**

## Setup

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variaveis de ambiente
cp .env.example .env
# Editar .env com suas credenciais

# 3. Inicializar banco de dados (com clientes de exemplo)
npm run init-db

# 4. Rodar testes
npm test
```

## Uso

```bash
# Iniciar scheduler (roda automaticamente as 08:00 seg-sex)
npm start

# Disparo manual (executa agora)
npm run send

# Painel web de gerenciamento
npm run dashboard
# Acesse http://localhost:3000
```

## Dashboard (Painel Web)

O painel permite:
- Ver resumo de envios do dia
- Adicionar/ativar/desativar clientes
- Editar templates de mensagem
- Pausar/retomar envios
- Disparar manualmente
- Ver logs de envio

## Estrutura

```
src/
  index.js          # Scheduler com cron
  dispatcher.js     # Logica de disparo
  templates.js      # Templates por dia da semana
  clientes.js       # CRUD de clientes
  sender.js         # Roteador de canais
  log.js            # Registro de envios
  db.js             # Banco SQLite
  dashboard.js      # Painel web (Express)
  send-now.js       # Disparo manual
  init-db.js        # Setup inicial
  test.js           # Testes
  channels/
    email.js        # Envio via SMTP
    whatsapp.js     # Envio via WhatsApp API
    sms.js          # Envio via Twilio
```

## API do Dashboard

| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | /api/clientes | Listar clientes |
| POST | /api/clientes | Criar cliente |
| PUT | /api/clientes/:id | Atualizar cliente |
| GET | /api/templates | Listar templates |
| PUT | /api/templates/:tipo | Atualizar template |
| GET | /api/logs | Listar logs |
| GET | /api/resumo | Resumo do dia |
| POST | /api/pausar | Pausar envios |
| POST | /api/retomar | Retomar envios |
| POST | /api/disparar | Disparar agora |
| GET | /api/status | Status do sistema |
