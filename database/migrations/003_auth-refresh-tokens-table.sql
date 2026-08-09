-- Up Migration
-- ============================================================================
-- 003: Tabla auth.refresh_tokens — Tokens de refresco JWT revocables
-- Consumida por: services/auth-api
-- ============================================================================

CREATE TABLE auth.refresh_tokens (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(512)  NOT NULL,    -- Hash SHA-256 del refresh token (no almacenar en claro)
  expires_at  TIMESTAMPTZ   NOT NULL,
  revoked_at  TIMESTAMPTZ   NULL,        -- NULL = activo; timestamp = revocado
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Índices para búsquedas frecuentes
CREATE INDEX idx_refresh_tokens_user_id ON auth.refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON auth.refresh_tokens (token_hash);
CREATE INDEX idx_refresh_tokens_active ON auth.refresh_tokens (user_id, expires_at)
  WHERE revoked_at IS NULL;

COMMENT ON TABLE auth.refresh_tokens IS 'Refresh tokens JWT con soporte para revocación y expiración.';
COMMENT ON COLUMN auth.refresh_tokens.token_hash IS 'Hash SHA-256 del token. Nunca almacenar el token en texto plano.';
COMMENT ON COLUMN auth.refresh_tokens.revoked_at IS 'NULL indica token activo. Un timestamp indica revocación explícita.';


-- Down Migration
DROP TABLE IF EXISTS auth.refresh_tokens CASCADE;
