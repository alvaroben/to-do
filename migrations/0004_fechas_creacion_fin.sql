-- Fecha de creación y de finalización de cada tarea ('' o 'AAAA-MM-DD', hora de República Dominicana).
-- Las tareas que ya existían quedan sin fecha: no hay registro de cuándo se crearon ni cuándo se terminaron.
ALTER TABLE tareas ADD COLUMN creada    TEXT NOT NULL DEFAULT '';
ALTER TABLE tareas ADD COLUMN terminada TEXT NOT NULL DEFAULT '';
