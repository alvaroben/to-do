// Una tarea.
//   GET    /api/tareas/:id  -> 200 tarea | 404
//   PUT    /api/tareas/:id  -> 200 tarea | 404 | 400   reemplaza la tarea completa (lo que no venga vuelve a su valor por defecto,
//                                                     salvo creada y terminada, que se conservan)
//   Al pasar a 'hecho' sin enviar terminada, se pone la fecha de hoy; al salir de 'hecho', terminada queda en ''.
//   PATCH  /api/tareas/:id  -> 200 tarea | 404 | 400   actualiza solo los campos enviados
//   DELETE /api/tareas/:id  -> 204 | 404

import { aTarea, error, hoy, idDe, json, leerJson, metodoNoPermitido, noEncontrada, origenValido, sinContenido, validar } from '../../../lib/tareas.js';

export async function onRequestGet({ params, env }) {
  const id = idDe(params.id);
  if (id === null) return noEncontrada();
  const fila = await env.DB.prepare('SELECT * FROM tareas WHERE id = ?').bind(id).first();
  return fila ? json(aTarea(fila)) : noEncontrada();
}

async function actualizar({ request, params, env }, completa) {
  if (!origenValido(request)) return error(403, 'origen no permitido');
  const id = idDe(params.id);
  if (id === null) return noEncontrada();
  const { body, fallo } = await leerJson(request);
  if (fallo) return fallo;
  const { datos, fallo: invalido } = validar(body, completa);
  if (invalido) return invalido;

  // Columnas a escribir (el JSON de "pasos" se guarda como texto y "hecha" sigue a "estado").
  const cols = { ...datos };
  // Un PUT sin fechas de creación o finalización conserva las que ya tiene la tarea.
  if (body.creada === undefined) delete cols.creada;
  if (body.terminada === undefined) delete cols.terminada;
  if (cols.pasos !== undefined) cols.pasos = JSON.stringify(cols.pasos);
  if (cols.estado !== undefined) {
    cols.hecha = cols.estado === 'hecho' ? 1 : 0;
    if (cols.estado !== 'hecho') cols.terminada = '';
  }

  const nombres = Object.keys(cols);
  const sets = nombres.map((c) => `${c} = ?`);
  const valores = nombres.map((c) => cols[c]);
  // Pasa a "hecho" sin fecha de finalización: hoy, salvo que ya estuviera hecha con su fecha
  // (en un UPDATE, "estado" y "terminada" son los valores anteriores de la fila).
  if (cols.estado === 'hecho' && cols.terminada === undefined) {
    sets.push(`terminada = CASE WHEN estado = 'hecho' AND terminada <> '' THEN terminada ELSE ? END`);
    valores.push(hoy());
  }
  const fila = await env.DB
    .prepare(`UPDATE tareas SET ${sets.join(', ')} WHERE id = ? RETURNING *`)
    .bind(...valores, id)
    .first();
  return fila ? json(aTarea(fila)) : noEncontrada();
}

export const onRequestPut = (ctx) => actualizar(ctx, true);
export const onRequestPatch = (ctx) => actualizar(ctx, false);

export async function onRequestDelete({ request, params, env }) {
  if (!origenValido(request)) return error(403, 'origen no permitido');
  const id = idDe(params.id);
  if (id === null) return noEncontrada();
  const fila = await env.DB.prepare('DELETE FROM tareas WHERE id = ? RETURNING id').bind(id).first();
  return fila ? sinContenido() : noEncontrada();
}

export const onRequest = () => metodoNoPermitido(['GET', 'PUT', 'PATCH', 'DELETE']);
