export const SECCIONES_MOVIL = [
  { id: 'inicio', etiqueta: 'Inicio', icono: 'ri-home-4-line', siempre: true },
  { id: 'horarios', etiqueta: 'Horario', icono: 'ri-time-line', detalle: 'Las clases de hoy y de la semana' },
  { id: 'bitacora', etiqueta: 'Bitácora', icono: 'ri-draft-line', detalle: 'Levantar un reporte de una alumna' },
  { id: 'kardex', etiqueta: 'Kárdex', icono: 'ri-file-user-line', detalle: 'Consultar las calificaciones de un estudiante' },
  { id: 'evaluaciones', etiqueta: 'Evaluaciones', icono: 'ri-file-edit-line', detalle: 'Capturar calificaciones del ciclo' },
];

export const MODULOS_SOLO_ESCRITORIO = [
  { id: 'asistencia', etiqueta: 'Asistencia general', icono: 'ri-calendar-check-line' },
  { id: 'cursos', etiqueta: 'Cursos extracurriculares', icono: 'ri-award-line' },
  { id: 'estudiantes', etiqueta: 'Matrícula', icono: 'ri-team-line' },
  { id: 'planEstudios', etiqueta: 'Plan de estudios', icono: 'ri-book-open-line' },
  { id: 'planTrabajo', etiqueta: 'Plan de trabajo', icono: 'ri-task-line' },
].map((m) => ({ ...m, detalle: 'Disponible en la versión de escritorio', escritorio: true }));

export const SECCIONES_ESTUDIANTE = [
  { id: 'inicio', etiqueta: 'Inicio', icono: 'ri-home-4-line', siempre: true },
  { id: 'horarios', etiqueta: 'Clases', icono: 'ri-time-line', detalle: 'Tus clases de hoy y de la semana' },
  { id: 'planTrabajo', etiqueta: 'Avance', icono: 'ri-task-line', detalle: 'Lo que llevas entregado en cada materia' },
  { id: 'asistencia', etiqueta: 'Asistencia', icono: 'ri-calendar-check-line', detalle: 'Tu asistencia por clase' },
  { id: 'kardex', etiqueta: 'Calificaciones', icono: 'ri-medal-line', detalle: 'Tus calificaciones del ciclo' },
];

export function avisoEspacio(espacio, carga) {
  if (carga.error) return `No se pudo cargar tu información: ${carga.error.mensaje}`;
  if (!espacio) return carga.cargando ? 'Cargando…' : 'Inicia sesión para ver tu información.';
  if (!espacio.ciclo) return 'Aún no hay un ciclo escolar en curso.';
  if (espacio.clases.length === 0) return `No tienes materias inscritas en el ciclo ${espacio.ciclo.id}.`;
  return null;
}
