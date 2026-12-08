-- migration 017: índice para ordenar incidentes por fecha (bandeja del panel sin filtros)
-- Sin este índice, ORDER BY created_at DESC, id DESC recorre toda la tabla y ordena en memoria (filesort).
-- statement
CREATE INDEX idx_incidents_created_id ON incidents (created_at, id);
