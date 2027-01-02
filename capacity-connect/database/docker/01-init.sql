-- PostgreSQL initialisation for CAPACITY CONNECT 2.0.
-- pgvector is optional: the application falls back to in-database JSON vectors.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
DO $$
BEGIN
  BEGIN
    CREATE EXTENSION IF NOT EXISTS vector;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pgvector unavailable, using documented vector fallback: %', SQLERRM;
  END;
END $$;
