-- ============================================================
-- Migration SQL para Supabase
-- Execute este script no SQL Editor do Supabase Dashboard:
-- https://supabase.com/dashboard → seu projeto → SQL Editor
-- ============================================================

-- Tabela de clientes
CREATE TABLE IF NOT EXISTS clientes (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT,
  email TEXT,
  canal TEXT NOT NULL DEFAULT 'email',
  ativo BOOLEAN NOT NULL DEFAULT true,
  aceita_mensagem BOOLEAN NOT NULL DEFAULT true,
  responsavel TEXT,
  criado_em TIMESTAMPTZ DEFAULT now(),
  atualizado_em TIMESTAMPTZ DEFAULT now()
);

-- Tabela de templates de mensagem
CREATE TABLE IF NOT EXISTS templates (
  id BIGSERIAL PRIMARY KEY,
  tipo_dia TEXT NOT NULL UNIQUE,
  mensagem TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ DEFAULT now()
);

-- Tabela de log de envios
CREATE TABLE IF NOT EXISTS log_envios (
  id BIGSERIAL PRIMARY KEY,
  data TEXT NOT NULL,
  hora TEXT NOT NULL,
  cliente_id BIGINT NOT NULL REFERENCES clientes(id),
  cliente_nome TEXT NOT NULL,
  canal TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  status TEXT NOT NULL,
  erro TEXT
);

-- Tabela de configurações
CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

-- Inserir templates padrão (ignora se já existirem)
INSERT INTO templates (tipo_dia, mensagem)
VALUES
  ('segunda', 'Bom dia, {nome}! Passando para desejar uma ótima semana!'),
  ('terca_quarta_quinta', 'Bom dia, {nome}! Passando para desejar um ótimo dia!'),
  ('sexta', 'Bom dia, {nome}! Passando para desejar um ótimo fim de semana!')
ON CONFLICT (tipo_dia) DO NOTHING;

-- Config padrão
INSERT INTO config (chave, valor)
VALUES ('envios_pausados', 'false')
ON CONFLICT (chave) DO NOTHING;

-- Habilitar Row Level Security (RLS) - recomendado pelo Supabase
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_envios ENABLE ROW LEVEL SECURITY;
ALTER TABLE config ENABLE ROW LEVEL SECURITY;

-- Policies para permitir acesso via anon key (para uso server-side)
-- Em produção, considere usar service_role key ou policies mais restritivas
CREATE POLICY "Permitir acesso total a clientes" ON clientes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir acesso total a templates" ON templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir acesso total a log_envios" ON log_envios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir acesso total a config" ON config FOR ALL USING (true) WITH CHECK (true);
