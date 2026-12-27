-- =============================================================================
-- Migración 001: Rol de músculos por ejercicio (principal vs. secundario)
--                y clasificación de equipamiento (requiere_maquina)
-- Proyecto: IronTrack
-- =============================================================================
-- Nota de diseño de clave primaria en "musculos_por_ejercicio":
--   Se mantiene la clave primaria compuesta ("ejercicio_id", "musculo_id")
--   SIN incluir "rol". De esta forma la base de datos impide a nivel de esquema
--   que un mismo músculo figure simultáneamente como 'principal' y 'secundario'
--   en el mismo ejercicio.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Dialecto PostgreSQL (100% idempotente)
-- -----------------------------------------------------------------------------
ALTER TABLE "ejercicios"
  ADD COLUMN IF NOT EXISTS "requiere_maquina" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "musculos_por_ejercicio"
  ADD COLUMN IF NOT EXISTS "rol" VARCHAR NOT NULL DEFAULT 'principal';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_musculos_por_ejercicio_rol'
  ) THEN
    ALTER TABLE "musculos_por_ejercicio"
      ADD CONSTRAINT chk_musculos_por_ejercicio_rol
      CHECK ("rol" IN ('principal', 'secundario'));
  END IF;
END $$;

-- Índice auxiliar para filtrar rápido por rol principal/secundario
CREATE INDEX IF NOT EXISTS "idx_musculos_por_ejercicio_rol"
  ON "musculos_por_ejercicio" ("ejercicio_id", "rol");

CREATE INDEX IF NOT EXISTS "idx_ejercicios_requiere_maquina"
  ON "ejercicios" ("requiere_maquina");

-- -----------------------------------------------------------------------------
-- Equivalente SQLite (>= 3.35, ejecutar una sola vez en bases existentes):
--
--   ALTER TABLE "ejercicios"
--     ADD COLUMN "requiere_maquina" BOOLEAN NOT NULL DEFAULT false;
--
--   ALTER TABLE "musculos_por_ejercicio"
--     ADD COLUMN "rol" VARCHAR NOT NULL DEFAULT 'principal'
--     CHECK ("rol" IN ('principal', 'secundario'));
--
--   CREATE INDEX IF NOT EXISTS "idx_musculos_por_ejercicio_rol"
--     ON "musculos_por_ejercicio" ("ejercicio_id", "rol");
--
--   CREATE INDEX IF NOT EXISTS "idx_ejercicios_requiere_maquina"
--     ON "ejercicios" ("requiere_maquina");
-- -----------------------------------------------------------------------------
