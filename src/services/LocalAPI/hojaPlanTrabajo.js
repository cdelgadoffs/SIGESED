import { STORE_HOJA, obtener, guardar } from './db.js';

export const PESTANA_CRITERIOS = 'Criterios';

export const COLUMNAS_CRITERIOS = ['docenteId', 'docente', 'alcance', 'tipo', 'criterio', 'porcentaje', 'cantidad', 'justificable', 'entregaProgramada', 'semanaInicio', 'version', 'actualizado', 'modificadoPorTI'];
export const COLUMNAS_REGISTROS = ['docenteId', 'grupoId', 'materia', 'criterio', 'numero', 'estudianteId', 'matricula', 'alumno', 'grupo', 'estatus', 'aciertos', 'fecha', 'capturadaPor', 'modificadoPorTI', 'actualizado'];

export const COLUMNAS_SIN_TAREA = ['docenteId', 'grupoId', 'materia', 'criterio', 'numero', 'capturadaPor', 'actualizado'];

export const COLUMNAS_PROGRAMACION = ['docenteId', 'grupoId', 'materia', 'criterio', 'numero', 'semana', 'dia', 'capturadaPor', 'actualizado'];

const NUMERICAS = new Set(['porcentaje', 'cantidad', 'version', 'numero', 'aciertos', 'semana', 'dia']);

export function pestanaRegistros(cicloId) {
  return `Registros ${cicloId}`;
}

export function pestanaProgramacion(cicloId) {
  return `Programación ${cicloId}`;
}

export function pestanaSinTarea(cicloId) {
  return `Sin tarea ${cicloId}`;
}

function aObjeto(columnas, fila) {
  return Object.fromEntries(columnas.map((c, i) => {
    const valor = fila[i] ?? '';
    return [c, NUMERICAS.has(c) && valor !== '' ? Number(valor) : valor];
  }));
}

export async function leerPestana(nombre, columnas) {
  const pestana = await obtener(STORE_HOJA, nombre);
  if (!pestana) return [];
  return pestana.filas.map((fila) => aObjeto(pestana.encabezados, fila)).map((o) => aObjeto(columnas, columnas.map((c) => o[c])));
}

export async function escribirPestana(nombre, columnas, objetos) {
  await guardar(STORE_HOJA, {
    nombre,
    encabezados: columnas,
    filas: objetos.map((o) => columnas.map((c) => (o[c] === null || o[c] === undefined ? '' : o[c]))),
  });
}

export const COLUMNAS_ASISTENCIA = ['tipo', 'fecha', 'estudianteId', 'matricula', 'alumno', 'grupoId', 'materia', 'docenteId', 'estatus', 'confirmacion', 'solicitadoEn', 'confirmadoPor', 'confirmadoEn', 'manual', 'motivo'];

export function pestanaAsistencia(cicloId) {
  return `Asistencia ${cicloId}`;
}
