import { STORE_HOJA, obtener, guardar } from './db.js';

export const PESTANA_CRITERIOS = 'Criterios';

export const COLUMNAS_CRITERIOS = ['docenteId', 'docente', 'alcance', 'tipo', 'criterio', 'porcentaje', 'cantidad', 'version', 'actualizado'];
export const COLUMNAS_REGISTROS = ['docenteId', 'grupoId', 'materia', 'criterio', 'numero', 'estudianteId', 'matricula', 'alumno', 'grupo', 'estatus', 'aciertos', 'fecha', 'capturadaPor', 'modificadoPorTI', 'actualizado'];

const NUMERICAS = new Set(['porcentaje', 'cantidad', 'version', 'numero', 'aciertos']);

export function pestanaRegistros(cicloId) {
  return `Registros ${cicloId}`;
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
