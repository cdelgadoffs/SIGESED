export const ALCANCE_GLOBAL = 'global';
export const SUGERIDA_NP = 'NP';
export const TIPO_EXAMEN = 'examen';
export const CRITERIO_EXAMEN = 'Examen';
export const SELECCION_CRITERIOS = 'criterios';
export const SELECCION_BITACORA = 'bitacora';
export const MAX_CASILLAS = 30;
export const MAX_PREGUNTAS = 200;
const SEMANA_EXAMENES = 'examenes';

const TONO_ESTATUS = { entregada: 'verde', justificada: 'naranja', 'sin-entrega': 'rojo' };

export function tonoEstatus(id) {
  return TONO_ESTATUS[id] ?? 'gris';
}

export function criteriosDe(filas, docenteId, alcance) {
  return filas
    .filter((f) => f.docenteId === docenteId && f.alcance === alcance)
    .map((f) => ({ tipo: f.tipo, nombre: f.criterio, porcentaje: f.porcentaje, cantidad: f.cantidad }))
    .sort((a, b) => (a.tipo === TIPO_EXAMEN ? -1 : b.tipo === TIPO_EXAMEN ? 1 : 0));
}

export function excepcionesDe(filas, docenteId) {
  return [...new Set(filas.filter((f) => f.docenteId === docenteId && f.alcance !== ALCANCE_GLOBAL).map((f) => f.alcance))];
}

export function criteriosEfectivos(filas, docenteId, materia) {
  const excepcion = criteriosDe(filas, docenteId, materia);
  return excepcion.length > 0 ? excepcion : criteriosDe(filas, docenteId, ALCANCE_GLOBAL);
}

export function sumaPorcentajes(criterios) {
  return criterios.reduce((t, c) => t + (Number(c.porcentaje) || 0), 0);
}

function entero(texto, minimo, maximo) {
  return /^\d+$/.test(String(texto)) && Number(texto) >= minimo && Number(texto) <= maximo;
}

export function criteriosValidos(criterios) {
  const examen = criterios.find((c) => c.tipo === TIPO_EXAMEN);
  const otros = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  const nombres = otros.map((c) => c.nombre.trim().toLocaleLowerCase('es-MX'));
  return !!examen && entero(examen.porcentaje, 0, 100) && entero(examen.cantidad, 1, MAX_PREGUNTAS)
    && otros.length > 0
    && nombres.every((n) => n && n !== CRITERIO_EXAMEN.toLocaleLowerCase('es-MX'))
    && new Set(nombres).size === nombres.length
    && otros.every((c) => entero(c.porcentaje, 1, 100) && entero(c.cantidad, 1, MAX_CASILLAS))
    && sumaPorcentajes(criterios) === 100;
}

export function valorCasilla(criterio) {
  const p = Number(criterio.porcentaje);
  const n = Number(criterio.cantidad);
  return p > 0 && n > 0 ? p / n : 0;
}

export function formatoPuntos(valor) {
  return String(Math.round(valor * 100) / 100);
}

export function registrosDeClase(registros, clase) {
  return registros.filter((r) => r.grupoId === clase.grupoId && r.materia === clase.materia && r.docenteId === clase.docenteId);
}

export function textoSugerida(sugerida) {
  if (sugerida === null || sugerida === undefined) return '—';
  return String(sugerida);
}

export function sugeridaDe(sugeridas, estudianteId, materia) {
  return sugeridas.find((s) => s.estudianteId === estudianteId && s.materia === materia) ?? null;
}

export function docentesDelPlan(personal, puedeImpartir, nombreCompleto) {
  return personal.filter(puedeImpartir).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es', { sensitivity: 'base' }));
}

export function docenteElegido(docentes, id) {
  return docentes.some((p) => p.id === id) ? id : docentes[0]?.id ?? null;
}

export function semanaDeExamenes(ciclo, semanasCatalogo) {
  const numero = semanasCatalogo.find((s) => s.id === SEMANA_EXAMENES)?.numero;
  return (ciclo?.semanas ?? []).find((s) => s.numero === numero) ?? null;
}

export function dentroDeSemana(semana, fecha) {
  return !!semana && fecha >= semana.inicio && fecha <= semana.fin;
}
