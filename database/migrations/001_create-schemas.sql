-- Up Migration
-- ============================================================================
-- 001: Crear esquemas PostgreSQL y extensiones
-- Aísla las tablas por dominio de negocio dentro de una única base de datos.
-- ============================================================================

-- Extensión para generación nativa de UUIDs (gen_random_uuid en PG 13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Esquemas por dominio de negocio
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS projects;
CREATE SCHEMA IF NOT EXISTS clients;

COMMENT ON SCHEMA auth IS 'Autenticación, usuarios, tokens y permisos RBAC.';
COMMENT ON SCHEMA projects IS 'Proyectos, hitos, entregables y notas de avance.';
COMMENT ON SCHEMA clients IS 'CRM de empresas clientes y perfiles corporativos.';


-- Down Migration
DROP SCHEMA IF EXISTS clients CASCADE;
DROP SCHEMA IF EXISTS projects CASCADE;
DROP SCHEMA IF EXISTS auth CASCADE;
DROP EXTENSION IF EXISTS "pgcrypto";
