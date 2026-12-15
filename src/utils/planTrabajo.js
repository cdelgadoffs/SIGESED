export const ALCANCE_GLOBAL = 'global';
export const SUGERIDA_NP = 'NP';
export const TIPO_EXAMEN = 'examen';
export const CRITERIO_EXAMEN = 'Examen';
export const SELECCION_CRITERIOS = 'criterios';
export const SELECCION_BITACORA = 'bitacora';
export const MAX_CASILLAS = 30;
export const MAX_PREGUNTAS = 200;
const SEMANA_EXAMENES = 'examenes';
export const ESTATUS_ENTREGADA = 'entregada';
export const ESTATUS_JUSTIFICADA = 'justificada';
export const ESTATUS_SIN_ENTREGA = 'sin-entrega';

const TONO_ESTATUS = { entregada: 'verde', justificada: 'naranja', 'sin-entrega': 'rojo', reprogramar: 'naranja' };

export function tonoEstatus(id) {
  return TONO_ESTATUS[id] ?? 'gris';
}

export function criteriosDe(filas, docenteId, alcance) {
  return filas
    .filter((f) => f.docenteId === docenteId && f.alcance === alcance)
    .map((f) => ({ tipo: f.tipo, nombre: f.criterio, porcentaje: f.porcentaje, cantidad: f.cantidad, justificable: f.tipo !== TIPO_EXAMEN && f.justificable !== false, entregaProgramada: f.tipo !== TIPO_EXAMEN && f.entregaProgramada === true, semanaInicio: f.tipo === TIPO_EXAMEN ? null : (Number(f.semanaInicio) || 1) }))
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
  return Math.round(criterios.reduce((t, c) => t + (Number(c.porcentaje) || 0), 0) * 100) / 100;
}

export function textoPorcentaje(texto) {
  const limpio = texto.replace(/[^\d.]/g, '');
  const [entero, ...resto] = limpio.split('.');
  return resto.length === 0 ? entero.slice(0, 3) : `${entero.slice(0, 3)}.${resto.join('').slice(0, 2)}`;
}

function porcentajeValido(texto, minimo) {
  return /^\d{1,3}(\.\d{1,2})?$/.test(String(texto)) && Number(texto) >= minimo && Number(texto) <= 100 && (minimo === 0 || Number(texto) > 0);
}

function entero(texto, minimo, maximo) {
  return /^\d+$/.test(String(texto)) && Number(texto) >= minimo && Number(texto) <= maximo;
}

export function criteriosValidos(criterios) {
  const examen = criterios.find((c) => c.tipo === TIPO_EXAMEN);
  const otros = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  const nombres = otros.map((c) => c.nombre.trim().toLocaleLowerCase('es-MX'));
  return !!examen && porcentajeValido(examen.porcentaje, 0) && entero(examen.cantidad, 1, MAX_PREGUNTAS)
    && otros.length > 0
    && nombres.every((n) => n && n !== CRITERIO_EXAMEN.toLocaleLowerCase('es-MX'))
    && new Set(nombres).size === nombres.length
    && otros.every((c) => porcentajeValido(c.porcentaje, 0.01) && entero(c.cantidad, 1, MAX_CASILLAS))
    && sumaPorcentajes(criterios) === 100;
}

export function casillasSinTarea(sinTarea, criterio) {
  return new Set(sinTarea.filter((s) => s.criterio === criterio.nombre).map((s) => s.numero));
}

export function casillasActivas(criterio, sinTarea = []) {
  const fuera = [...casillasSinTarea(sinTarea, criterio)].filter((n) => n >= 1 && n <= Number(criterio.cantidad));
  return Number(criterio.cantidad) - fuera.length;
}

export function valorCasilla(criterio, sinTarea = []) {
  const p = Number(criterio.porcentaje);
  const n = criterio.tipo === TIPO_EXAMEN ? Number(criterio.cantidad) : casillasActivas(criterio, sinTarea);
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

export function plazoDe(programacion, clase, criterio, numero) {
  return programacion.find((p) => p.grupoId === clase.grupoId && p.materia === clase.materia && p.docenteId === clase.docenteId && p.criterio === criterio && p.numero === numero) ?? null;
}

export function estadoPlazo(plazo, hoy) {
  if (!plazo?.abre) return 'sin-calendario';
  if (hoy < plazo.abre) return 'programada';
  if (hoy > plazo.cierra) return 'vencida';
  return 'abierta';
}

export function estatusPermitidos(catalogo, criterio) {
  const examen = criterio.tipo === TIPO_EXAMEN;
  return catalogo.filter((e) => (e.id !== ESTATUS_JUSTIFICADA || criterio.justificable) && (!e.soloExamen || examen)).map((e) => e.id);
}

export function estadosDeAlumno(criterio, registros, sinTarea, estudianteId, plazoDeCasilla, hoy) {
  const propios = registros.filter((r) => r.criterio === criterio.nombre);
  if (criterio.tipo === TIPO_EXAMEN) {
    const propio = propios.find((r) => r.estudianteId === estudianteId);
    return [{ numero: 1, estado: propio?.estatus ?? (propios.length > 0 ? ESTATUS_SIN_ENTREGA : 'pendiente'), aciertos: propio?.aciertos ?? null }];
  }
  const fuera = casillasSinTarea(sinTarea, criterio);
  return Array.from({ length: Number(criterio.cantidad) || 0 }, (_, i) => i + 1).map((numero) => {
    if (fuera.has(numero)) return { numero, estado: 'st' };
    const deCasilla = propios.filter((r) => r.numero === numero);
    const propio = deCasilla.find((r) => r.estudianteId === estudianteId);
    if (propio) return { numero, estado: propio.estatus, fecha: propio.fecha };
    return { numero, estado: estadoPlazo(plazoDeCasilla(numero), hoy) === 'vencida' ? ESTATUS_SIN_ENTREGA : 'pendiente' };
  });
}

export const SEMANAS_DE_CLASE = 6;

export function cicloEnCursoDelPlan(ciclos) {
  return ciclos.find((c) => c.iniciado && !c.cerrado) ?? null;
}

export const NIVELES_RENDIMIENTO = {
  excelente: { texto: 'Excelente', color: '#16a34a' },
  bueno: { texto: 'Bueno', color: '#2563eb' },
  regular: { texto: 'Regular', color: '#d97706' },
  malo: { texto: 'Malo', color: '#dc2626' },
};

export const ESTATUS_REPROGRAMAR = 'reprogramar';
export const SEMANA_CIERRE = 8;

export function semanaDeCierre(ciclo) {
  return (ciclo?.semanas ?? []).find((s) => s.numero === SEMANA_CIERRE) ?? null;
}

export function examenDeClase(plan, clase) {
  const registros = plan.registros.filter((r) => r.grupoId === clase.grupoId && r.materia === clase.materia && r.docenteId === clase.docenteId && r.criterio === CRITERIO_EXAMEN);
  const con = new Set(registros.map((r) => r.estudianteId));
  return {
    completo: clase.alumnos.length > 0 && clase.alumnos.every((id) => con.has(id)),
    reprogramados: new Set(registros.filter((r) => r.estatus === ESTATUS_REPROGRAMAR).map((r) => r.estudianteId)),
  };
}

export function actaDisponibleParaDocente(plan, docenteId) {
  return plan.clases.some((c) => c.docenteId === docenteId && examenDeClase(plan, c).completo);
}

export function nivelDeRendimiento(porcentaje) {
  if (porcentaje >= 90) return 'excelente';
  if (porcentaje >= 80) return 'bueno';
  if (porcentaje >= 70) return 'regular';
  return 'malo';
}

export function promedioAcumulado(sugeridas) {
  const conRegistros = sugeridas.filter((s) => s.sugerida !== null && s.sugerida !== undefined);
  if (conRegistros.length === 0) return null;
  const total = conRegistros.reduce((suma, s) => suma + (s.acumulado ?? 0), 0);
  return Math.round((total / conRegistros.length) * 100) / 100;
}
