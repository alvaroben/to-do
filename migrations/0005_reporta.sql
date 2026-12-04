-- Persona que reportó (pidió) la tarea. '' si no se sabe.
ALTER TABLE tareas ADD COLUMN reporta TEXT NOT NULL DEFAULT '';
