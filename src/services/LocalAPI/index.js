import { ApiError } from '../ApiError.js';
import { CATALOGOS_SEMILLA } from './semilla.js';
import {
  STORE_CATALOGOS, STORE_UNICOS, STORE_PERSONAL, STORE_ESTUDIANTES, STORE_CICLOS, STORE_EVALUACIONES, STORE_GRUPOS, STORE_REPORTES, STORE_INSCRIPCIONES, STORE_KARDEX, STORE_CURSOS, STORE_MENCIONES,
  obtenerTodos, obtener, guardar, escribirVarios, DB_VERSION, almacenesRespaldo, leerTodo, reemplazarTodo,
} from './db.js';
import {
  usuarioActual, esSuperusuario, exigirPromedioMencion, exigirAccion, exigirEscritura, alcanceEscritura, calificacionesDelDocente, fijarSesion, sesionDeTokenEntra, sesionDeTokenGoogle, exigirRol, ROL_ADMINISTRADOR_TI, armarRespaldo, validarRespaldo, prepararRegistro, exigirVersion,
  exigirPlantel, generarMatricula, ordenarPersonas, validarRolesDisponibles, validarRolesAsignables, ciclosDelAnio, ordenarCiclos,
  prepararEvaluacion, idEvaluacion, conPromedio,
  validarNombreGrupoUnico, ordenarGrupos,
  prepararConfiguracionCiclo, validarCicloSinEncimar, cicloConDerivados, hoyServidor,
  exigirCicloPreparable, prepararInscripcion, validarDocentesSinChoque, pendientesDeInicio, idInscripcion,
  idPersonalizada, inscripcionDeEstudiante, prepararEstudiantesPersonalizada,
  exigirEstudiante, nombreParaEstudiante, cicloDelEstudiante, avanceDelAlumno,
  validarFechaReporte, cicloDeFecha, ordenarReportes,
  prepararCalificacionKardex, validarMateriaKardexUnica, armarKardex, materiasAcreditadas, exigirNoAcreditadas, prepararMateriaManual,
  alcanceLectura, docenteDelPlan, exigirDocente, prepararCriterios, validarAlcanceCriterios, criteriosEfectivos, exigirCicloDelPlan, prepararEntregas, exigirAsistencia, semanaDeExamenes, exigirSemanaExamenes, calificacionSugerida, aplicarSugeridas, prepararSinTarea, exigirCasillaVigente, esJustificable, esEntregaProgramada, semanaInicioDe, exigirSemanasInicioFijas, rendimientoDe, avanzarCuatrimestre, exigirVentanaExamen, exigirExamenParaActa, SEMANA_CIERRE, CRITERIO_EXAMEN, plazosDeClase, prepararProgramacion, ALCANCE_GLOBAL,
  minutosAhora, minutosDeHora, diaDeHoy, inicioContinuo, estatusPorVentana, fechasDeSesion, faltasDeAlumno, estadoDeSesion, CONFIRMACION_PENDIENTE, CONFIRMACION_CONFIRMADA, CONFIRMACION_DENEGADA, ASISTENCIA_RETARDO,
  filaReprobada, recuperacionesDe, cicloParaCurso, exigirCursoModificable, fechaDeCurso, folioSiguiente, prepararMencion, prepararCurso, cursoConDerivados, ordenarCursos,
} from './reglas.js';
import {
  PESTANA_CRITERIOS, COLUMNAS_CRITERIOS, COLUMNAS_REGISTROS, COLUMNAS_SIN_TAREA, COLUMNAS_PROGRAMACION, pestanaRegistros, pestanaSinTarea, pestanaProgramacion, leerPestana, escribirPestana, COLUMNAS_ASISTENCIA, pestanaAsistencia,
} from './hojaPlanTrabajo.js';

const CLAVE_PLANTEL = 'plantel';
const CLAVE_ASISTENCIA = 'asistencia';
const ROLES_COORDINACION = [ROL_ADMINISTRADOR_TI, 'coordinador-educativo'];

async function exigirExistente(store, id, mensaje) {
  const registro = id ? await obtener(store, id) : null;
  if (!registro) throw new ApiError('NO_ENCONTRADO', mensaje);
  return registro;
}

function nuevoRegistro(datos) {
  const ahora = new Date().toISOString();
  return { id: crypto.randomUUID(), ...datos, version: 1, creadoEn: ahora, creadoPor: usuarioActual().id, modificadoEn: ahora };
}

function registroEditado(actual, datos) {
  return { ...actual, ...datos, version: actual.version + 1, modificadoEn: new Date().toISOString() };
}

async function eliminar(store, id, modulo) {
  exigirEscritura(modulo);
  await exigirExistente(store, id, 'El registro no existe.');
  await escribirVarios({ borrar: [{ store, id }] });
  return { id };
}

export async function iniciarSesionEntra(token) {
  const { roles = [] } = await listarCatalogos();
  const sesion = sesionDeTokenEntra(token, {
    inquilino: import.meta.env.VITE_ENTRA_TENANT_ID,
    cliente: import.meta.env.VITE_ENTRA_CLIENT_ID,
  }, roles);
  fijarSesion(sesion);
  return sesion;
}

export async function iniciarSesionGoogle(credencial) {
  const [personal, estudiantes] = await Promise.all([obtenerTodos(STORE_PERSONAL), obtenerTodos(STORE_ESTUDIANTES)]);
  const { roles = [] } = await listarCatalogos();
  const sesion = sesionDeTokenGoogle(credencial, import.meta.env.VITE_GOOGLE_CLIENT_ID, personal, estudiantes, roles);
  fijarSesion(sesion);
  return sesion;
}

export async function cerrarSesion() {
  fijarSesion(null);
  return { cerrada: true };
}

const ROLES_RESPALDO = [ROL_ADMINISTRADOR_TI];
const SOLO_RESPALDO = 'Solo el Administrador TI puede manejar respaldos.';

export async function exportarRespaldo() {
  exigirRol(ROLES_RESPALDO, SOLO_RESPALDO);
  return armarRespaldo(await leerTodo(), DB_VERSION);
}

export async function restaurarRespaldo(respaldo) {
  exigirRol(ROLES_RESPALDO, SOLO_RESPALDO);
  const datos = validarRespaldo(respaldo, DB_VERSION, almacenesRespaldo());
  if (respaldo.version < DB_VERSION) {
    datos.catalogos = [...datos.catalogos.filter((c) => c.nombre !== 'roles'), { nombre: 'roles', items: CATALOGOS_SEMILLA.roles }];
    ['estatusEntrega', 'reglasPlanTrabajo'].forEach((nombre) => {
      if (!datos.catalogos.some((c) => c.nombre === nombre)) datos.catalogos.push({ nombre, items: CATALOGOS_SEMILLA[nombre] });
    });
  }
  await reemplazarTodo(datos);
  return { restaurado: true, generadoEn: respaldo.generadoEn ?? null };
}

export async function listarCatalogos() {
  const filas = await obtenerTodos(STORE_CATALOGOS);
  return Object.fromEntries(filas.map((f) => [f.nombre, f.items]));
}

export async function crearMateria(datos) {
  exigirEscritura('planEstudios');
  const { programasEducativos = [], materias = [] } = await listarCatalogos();
  const materia = prepararMateriaManual(datos, programasEducativos, materias);
  await guardar(STORE_CATALOGOS, { nombre: 'materias', items: [...materias, materia] });
  return materia;
}

export async function obtenerPlantel() {
  const guardado = await obtener(STORE_UNICOS, CLAVE_PLANTEL);
  if (!guardado) return null;
  const plantel = { ...guardado };
  delete plantel.clave;
  return plantel;
}

export async function guardarPlantel(version, datos) {
  exigirEscritura('panelControl');
  const limpio = prepararRegistro('plantel', datos, await listarCatalogos());
  const actual = await obtenerPlantel();
  let plantel;
  if (actual) {
    exigirVersion(actual, version);
    const { id, version: v, creadoEn, creadoPor, modificadoEn } = actual;
    plantel = registroEditado({ id, version: v, creadoEn, creadoPor, modificadoEn }, limpio);
  } else {
    plantel = nuevoRegistro(limpio);
  }
  await guardar(STORE_UNICOS, { clave: CLAVE_PLANTEL, ...plantel });
  return plantel;
}

async function catalogosConGrupos() {
  return { ...(await listarCatalogos()), grupos: await obtenerTodos(STORE_GRUPOS) };
}

async function validarPersona(tipo, datos, idPropio = null) {
  const catalogos = await catalogosConGrupos();
  const limpio = prepararRegistro(tipo, datos, catalogos);
  exigirPlantel(await obtenerPlantel());
  if (tipo === 'personal') {
    const otros = (await obtenerTodos(STORE_PERSONAL)).filter((p) => p.id !== idPropio);
    validarRolesAsignables(limpio.roles, catalogos);
    validarRolesDisponibles(limpio.roles, otros, catalogos);
  }
  return limpio;
}

export async function listarGrupos() {
  return ordenarGrupos((await obtenerTodos(STORE_GRUPOS)).map((g) => ({ ...g, activo: g.activo ?? true })));
}

async function validarGrupo(datos, idPropio = null) {
  const limpio = prepararRegistro('grupo', datos, await listarCatalogos());
  exigirPlantel(await obtenerPlantel());
  validarNombreGrupoUnico(limpio.nombre, (await obtenerTodos(STORE_GRUPOS)).filter((g) => g.id !== idPropio));
  return limpio;
}

export async function crearGrupo(datos) {
  exigirEscritura('matricula');
  const registro = nuevoRegistro(await validarGrupo(datos));
  await guardar(STORE_GRUPOS, registro);
  return registro;
}

export async function editarGrupo(id, version, cambios) {
  exigirEscritura('matricula');
  const actual = await exigirExistente(STORE_GRUPOS, id, 'El grupo no existe.');
  exigirVersion(actual, version);
  const registro = registroEditado(actual, await validarGrupo({ activo: true, ...actual, ...cambios }, id));
  await guardar(STORE_GRUPOS, registro);
  return registro;
}

export async function eliminarGrupo(id) {
  const conAlumnos = (await obtenerTodos(STORE_ESTUDIANTES)).some((e) => e.grupo === id);
  const inscrito = (await obtenerTodos(STORE_INSCRIPCIONES)).some((i) => i.grupoId === id);
  if (conAlumnos || inscrito) {
    throw new ApiError('EN_USO', 'No se puede eliminar: el grupo tiene estudiantes o está inscrito en algún ciclo escolar.');
  }
  return eliminar(STORE_GRUPOS, id, 'matricula');
}

export async function listarPersonal() {
  return ordenarPersonas((await obtenerTodos(STORE_PERSONAL)).map((p) => ({ ...p, roles: p.roles ?? [], activo: p.activo ?? true })));
}

export async function crearPersonal(datos) {
  exigirEscritura('matricula');
  const registro = nuevoRegistro(await validarPersona('personal', datos));
  await guardar(STORE_PERSONAL, registro);
  return registro;
}

export async function editarPersonal(id, version, cambios) {
  exigirEscritura('matricula');
  const actual = await exigirExistente(STORE_PERSONAL, id, 'El registro no existe.');
  exigirVersion(actual, version);
  const registro = registroEditado(actual, await validarPersona('personal', { activo: true, ...actual, ...cambios }, id));
  await guardar(STORE_PERSONAL, registro);
  return registro;
}

export async function eliminarPersonal(id) {
  if ((await obtenerTodos(STORE_CURSOS)).some((c) => c.docenteId === id)) {
    throw new ApiError('EN_USO', 'No se puede eliminar: imparte cursos extracurriculares.');
  }
  const inscripciones = await obtenerTodos(STORE_INSCRIPCIONES);
  if (inscripciones.some((i) => i.materias.some((m) => m.docenteId === id))) {
    throw new ApiError('EN_USO', 'No se puede eliminar: es docente de materias inscritas en algún ciclo escolar.');
  }
  return eliminar(STORE_PERSONAL, id, 'matricula');
}

export async function listarEstudiantes() {
  return ordenarPersonas((await obtenerTodos(STORE_ESTUDIANTES)).map((e) => ({ ...e, genero: e.genero ?? '', activo: e.activo ?? true, cuatrimestre: e.cuatrimestre ?? 1, tutorPropio: e.tutorPropio ?? false })));
}

export async function crearEstudiante(datos) {
  exigirAccion('matricula', 'estudiantes.crear', 'Tu rol no permite registrar estudiantes.');
  if (Number(datos?.cuatrimestre ?? 1) !== 1) exigirAccion('matricula', 'estudiantes.cuatrimestre', 'Tu rol no permite asignar el cuatrimestre: el estudiante empieza en el 1°.');
  const limpio = await validarPersona('estudiante', datos);
  const existentes = new Set((await obtenerTodos(STORE_ESTUDIANTES)).map((e) => e.matricula));
  const registro = nuevoRegistro({ matricula: generarMatricula(limpio, existentes), ...limpio });
  await guardar(STORE_ESTUDIANTES, registro);
  return registro;
}

export async function editarEstudiante(id, version, cambios) {
  if (cambios && 'matricula' in cambios) throw new ApiError('VALIDACION', 'La matrícula no se puede cambiar.');
  const actual = await exigirExistente(STORE_ESTUDIANTES, id, 'El registro no existe.');
  const cambia = (campo) => cambios && campo in cambios && String(cambios[campo]) !== String(actual[campo] ?? (campo === 'activo' ? true : campo === 'cuatrimestre' ? 1 : ''));
  const otros = Object.keys(cambios ?? {}).filter((c) => !['activo', 'cuatrimestre', 'grupo'].includes(c) && cambia(c));
  if (otros.length > 0) exigirAccion('matricula', 'estudiantes.editar', 'Tu rol no permite editar estudiantes.');
  if (cambia('activo')) exigirAccion('matricula', 'estudiantes.estado', 'Tu rol no permite activar o desactivar estudiantes.');
  if (cambia('cuatrimestre')) exigirAccion('matricula', 'estudiantes.cuatrimestre', 'Tu rol no permite cambiar el cuatrimestre.');
  if (cambia('grupo')) exigirAccion('matricula', 'estudiantes.grupo', 'Tu rol no permite cambiar de grupo al estudiante.');
  if (!otros.length && !cambia('activo') && !cambia('cuatrimestre') && !cambia('grupo')) exigirAccion('matricula', 'estudiantes.editar', 'Tu rol no permite editar estudiantes.');
  exigirVersion(actual, version);
  const registro = registroEditado(actual, await validarPersona('estudiante', { activo: true, ...actual, ...cambios }));
  await guardar(STORE_ESTUDIANTES, registro);
  return registro;
}

export async function eliminarEstudiante(id) {
  if ((await obtenerTodos(STORE_INSCRIPCIONES)).some((i) => (i.estudiantes ?? []).includes(id))) {
    throw new ApiError('EN_USO', 'No se puede eliminar: el estudiante está en un horario personalizado.');
  }
  if ((await obtenerTodos(STORE_MENCIONES)).some((m) => m.estudianteId === id)) {
    throw new ApiError('CON_EVALUACIONES', 'No se puede eliminar: el estudiante tiene una mención honorífica.');
  }
  if ((await obtenerTodos(STORE_CURSOS)).some((c) => c.voluntarios.includes(id) || c.acreditados.includes(id))) {
    throw new ApiError('CON_EVALUACIONES', 'No se puede eliminar: el estudiante está inscrito o acreditó cursos extracurriculares.');
  }
  const evaluaciones = await obtenerTodos(STORE_EVALUACIONES);
  if (evaluaciones.some((e) => e.estudianteId === id)) {
    throw new ApiError('CON_EVALUACIONES', 'No se puede eliminar: el estudiante tiene evaluaciones registradas.');
  }
  const kardex = await obtenerTodos(STORE_KARDEX);
  if (kardex.some((k) => k.estudianteId === id)) {
    throw new ApiError('CON_EVALUACIONES', 'No se puede eliminar: el estudiante tiene calificaciones en su kárdex.');
  }
  return eliminar(STORE_ESTUDIANTES, id, 'matricula');
}

async function datosPreparacion() {
  return {
    catalogos: await listarCatalogos(),
    grupos: await obtenerTodos(STORE_GRUPOS),
    inscripciones: await obtenerTodos(STORE_INSCRIPCIONES),
    personal: await obtenerTodos(STORE_PERSONAL),
  };
}

function cicloParaEntregar(guardado, datos, hoy) {
  const ciclo = cicloConDerivados(guardado, datos.catalogos.semanasCiclo || [], hoy);
  return { ...ciclo, pendientesInicio: pendientesDeInicio(ciclo, datos, hoy) };
}

async function entregarCiclo(guardado) {
  return cicloParaEntregar(guardado, await datosPreparacion(), hoyServidor());
}

export async function listarCiclos() {
  const datos = await datosPreparacion();
  const hoy = hoyServidor();
  return ordenarCiclos(await obtenerTodos(STORE_CICLOS)).map((c) => cicloParaEntregar(c, datos, hoy));
}

export async function configurarCiclo(id, version, datos) {
  exigirEscritura('inicio');
  const actual = await exigirExistente(STORE_CICLOS, id, 'El ciclo escolar no existe.');
  exigirVersion({ version: actual.version ?? 1 }, version);
  const todos = await listarCiclos();
  const superusuario = esSuperusuario();
  if (!superusuario) exigirCicloPreparable({ ...actual, cerrado: actual.cerrado ?? false }, todos);
  const { semanasCiclo = [] } = await listarCatalogos();
  const { fechaFin, ...limpio } = prepararConfiguracionCiclo(datos, semanasCiclo);
  validarCicloSinEncimar(id, limpio.fechaInicio, fechaFin, todos);
  const ahora = new Date().toISOString();
  const fijo = actual.iniciado || actual.cerrado;
  const rastro = superusuario && fijo ? { modificadoPorTI: { en: ahora, por: usuarioActual().id } } : {};
  const registro = { ...actual, ...limpio, ...rastro, version: (actual.version ?? 1) + 1, modificadoEn: ahora };
  await guardar(STORE_CICLOS, registro);
  return entregarCiclo(registro);
}

export async function crearCiclosAnuales(anio) {
  exigirEscritura('panelControl');
  const ciclos = ciclosDelAnio(anio);
  const existentes = new Set((await obtenerTodos(STORE_CICLOS)).map((c) => c.id));
  const ahora = new Date().toISOString();
  const nuevos = ciclos
    .filter((c) => !existentes.has(c.id))
    .map((c) => ({ ...c, creadoEn: ahora, creadoPor: usuarioActual().id }));
  await escribirVarios({ poner: nuevos.map((valor) => ({ store: STORE_CICLOS, valor })) });
  return listarCiclos();
}

export async function concluirCiclo(id, version) {
  exigirEscritura('panelControl');
  const actual = await exigirExistente(STORE_CICLOS, id, 'El ciclo escolar no existe.');
  exigirVersion({ version: actual.version ?? 1 }, version);
  if (!actual.fechaInicio) throw new ApiError('VALIDACION', 'Configura el ciclo antes de concluirlo.');
  if (actual.cerrado) throw new ApiError('VALIDACION', `El ciclo ${id} ya está concluido.`);
  const ahora = new Date().toISOString();
  const registro = { ...actual, cerrado: true, cerradoEn: ahora, cerradoPor: usuarioActual().id, version: (actual.version ?? 1) + 1, modificadoEn: ahora };
  await guardar(STORE_CICLOS, registro);
  if (actual.iniciado) {
    const inscripciones = (await obtenerTodos(STORE_INSCRIPCIONES)).filter((i) => i.cicloId === id);
    const cursaron = (await obtenerTodos(STORE_ESTUDIANTES)).filter((e) => e.activo !== false && inscripcionDeEstudiante(inscripciones, id, e));
    for (const e of cursaron) await guardar(STORE_ESTUDIANTES, { ...avanzarCuatrimestre(e), version: (e.version ?? 1) + 1, modificadoEn: ahora });
  }
  return entregarCiclo(registro);
}

export async function iniciarCiclo(id, version) {
  exigirEscritura('inicio');
  const actual = await exigirExistente(STORE_CICLOS, id, 'El ciclo escolar no existe.');
  exigirVersion({ version: actual.version ?? 1 }, version);
  if (actual.cerrado) throw new ApiError('VALIDACION', `El ciclo ${id} ya está concluido.`);
  exigirCicloPreparable(actual, await listarCiclos());
  const { pendientesInicio } = await entregarCiclo(actual);
  if (pendientesInicio.length > 0) {
    const grupos = await obtenerTodos(STORE_GRUPOS);
    const conGrupo = (p) => (p.grupoId ? `${grupos.find((g) => g.id === p.grupoId)?.nombre ?? p.grupoId}: ${p.mensaje}` : p.mensaje);
    throw new ApiError('CICLO_INCOMPLETO', `Aún no se puede iniciar el ciclo ${id}. ${pendientesInicio.map(conGrupo).join(' ')}`);
  }
  const ahora = new Date().toISOString();
  const registro = { ...actual, iniciado: true, iniciadoEn: ahora, iniciadoPor: usuarioActual().id, version: (actual.version ?? 1) + 1, modificadoEn: ahora };
  await guardar(STORE_CICLOS, registro);
  return entregarCiclo(registro);
}

export async function listarInscripciones() {
  return obtenerTodos(STORE_INSCRIPCIONES);
}

export async function guardarInscripcion(cicloId, grupoId, version, datos) {
  exigirEscritura('inicio');
  const ciclo = await exigirExistente(STORE_CICLOS, cicloId, 'El ciclo escolar no existe.');
  const grupo = await exigirExistente(STORE_GRUPOS, grupoId, 'El grupo no existe.');
  const superusuario = esSuperusuario();
  if (!superusuario) {
    if (ciclo.cerrado) throw new ApiError('VALIDACION', `El ciclo ${cicloId} ya se concluyó y no se puede modificar.`);
    exigirCicloPreparable(ciclo, await listarCiclos());
    if (grupo.activo === false) throw new ApiError('VALIDACION', `El grupo ${grupo.nombre} está inactivo: solo se inscriben grupos activos.`);
  }
  const rastro = superusuario && (ciclo.iniciado || ciclo.cerrado) ? { modificadoPorTI: { en: new Date().toISOString(), por: usuarioActual().id } } : {};
  const { catalogos, grupos, inscripciones, personal } = await datosPreparacion();
  const limpio = prepararInscripcion(datos, grupo, catalogos, personal);
  const id = idInscripcion(cicloId, grupoId);
  const otras = inscripciones.filter((i) => i.cicloId === cicloId && i.id !== id);
  validarDocentesSinChoque(limpio.materias, otras, grupos, personal, catalogos, grupoId);
  const actual = inscripciones.find((i) => i.id === id);
  let inscripcion;
  if (actual) {
    exigirVersion(actual, version);
    inscripcion = registroEditado(actual, { ...limpio, ...rastro });
  } else {
    const ahora = new Date().toISOString();
    inscripcion = { id, cicloId, grupoId, ...limpio, ...rastro, version: 1, creadoEn: ahora, creadoPor: usuarioActual().id, modificadoEn: ahora };
  }
  await guardar(STORE_INSCRIPCIONES, inscripcion);
  return inscripcion;
}

export async function guardarHorarioPersonalizado(cicloId, grupoId, id, version, datos) {
  exigirEscritura('inicio');
  const ciclo = await exigirExistente(STORE_CICLOS, cicloId, 'El ciclo escolar no existe.');
  const grupo = await exigirExistente(STORE_GRUPOS, grupoId, 'El grupo no existe.');
  const superusuario = esSuperusuario();
  if (ciclo.cerrado && !superusuario) throw new ApiError('VALIDACION', `El ciclo ${cicloId} ya se concluyó y no se puede modificar.`);
  const { catalogos, grupos, inscripciones, personal } = await datosPreparacion();
  const actual = id ? inscripciones.find((i) => i.id === id && i.personalizada) : null;
  if (id && !actual) throw new ApiError('NO_ENCONTRADO', 'El horario personalizado no existe.');
  if (actual) exigirVersion(actual, version);
  const limpio = prepararInscripcion(datos, grupo, catalogos, personal, true);
  if (limpio.materias.length === 0) throw new ApiError('VALIDACION', 'Agrega al menos una materia al horario personalizado.');
  const otras = inscripciones.filter((i) => i.cicloId === cicloId && i.id !== actual?.id);
  validarDocentesSinChoque(limpio.materias, otras, grupos, personal, catalogos, grupoId);
  const estudiantes = prepararEstudiantesPersonalizada(datos?.estudiantes, await obtenerTodos(STORE_ESTUDIANTES), otras.filter((i) => i.personalizada), actual?.estudiantes ?? []);
  const rastro = superusuario && ciclo.cerrado ? { modificadoPorTI: { en: new Date().toISOString(), por: usuarioActual().id } } : {};
  let registro;
  if (actual) registro = registroEditado(actual, { ...limpio, estudiantes, ...rastro });
  else {
    const ahora = new Date().toISOString();
    registro = { id: idPersonalizada(cicloId, grupoId), cicloId, grupoId, personalizada: true, estudiantes, ...limpio, ...rastro, version: 1, creadoEn: ahora, creadoPor: usuarioActual().id, modificadoEn: ahora };
  }
  await guardar(STORE_INSCRIPCIONES, registro);
  return registro;
}

export async function eliminarHorarioPersonalizado(id) {
  exigirEscritura('inicio');
  const actual = await exigirExistente(STORE_INSCRIPCIONES, id, 'El horario personalizado no existe.');
  if (!actual.personalizada) throw new ApiError('VALIDACION', 'Solo se eliminan horarios personalizados.');
  const ciclo = await obtener(STORE_CICLOS, actual.cicloId);
  if (ciclo?.cerrado && !esSuperusuario()) throw new ApiError('VALIDACION', `El ciclo ${actual.cicloId} ya se concluyó y no se puede modificar.`);
  return eliminar(STORE_INSCRIPCIONES, id, 'inicio');
}

async function recuperadasDe(estudianteId) {
  return [...recuperacionesDe(estudianteId, await obtenerTodos(STORE_CURSOS)).keys()];
}

async function acreditadasFuera(estudianteId, cicloId) {
  const [registros, evaluaciones, ciclos] = await Promise.all([obtenerTodos(STORE_KARDEX), obtenerTodos(STORE_EVALUACIONES), obtenerTodos(STORE_CICLOS)]);
  return materiasAcreditadas(estudianteId, registros, evaluaciones, ciclos, { excluirCicloId: cicloId, recuperadas: await recuperadasDe(estudianteId) });
}

async function materiasInscritasDe(estudianteId, cicloId) {
  const estudiante = await obtener(STORE_ESTUDIANTES, estudianteId);
  const inscripcion = inscripcionDeEstudiante(await obtenerTodos(STORE_INSCRIPCIONES), cicloId, estudiante);
  const fuera = await acreditadasFuera(estudianteId, cicloId);
  return (inscripcion?.materias ?? []).filter((m) => !fuera.has(m.materia)).length;
}

export async function listarEvaluaciones() {
  const evaluaciones = await obtenerTodos(STORE_EVALUACIONES);
  return Promise.all(evaluaciones.map(async (e) => conPromedio(e, await materiasInscritasDe(e.estudianteId, e.cicloId))));
}

export async function guardarEvaluacion(estudianteId, cicloId, version, datos) {
  const alcance = alcanceEscritura('evaluaciones');
  const estudiante = await exigirExistente(STORE_ESTUDIANTES, estudianteId, 'El estudiante no existe.');
  const ciclo = await exigirExistente(STORE_CICLOS, cicloId, 'El ciclo escolar no existe.');
  if (!ciclo.iniciado) throw new ApiError('VALIDACION', `El ciclo ${cicloId} aún no se inicia: las evaluaciones se capturan en un ciclo iniciado.`);
  const grupo = await exigirExistente(STORE_GRUPOS, estudiante.grupo, 'El estudiante no tiene un grupo válido.');
  const inscripcion = inscripcionDeEstudiante(await obtenerTodos(STORE_INSCRIPCIONES), cicloId, { ...estudiante, grupo: grupo.id });
  const inscritas = new Set((inscripcion?.materias ?? []).map((m) => m.materia));
  const { materias = [] } = await listarCatalogos();
  const id = idEvaluacion(cicloId, estudianteId);
  const actual = await obtener(STORE_EVALUACIONES, id);
  const limpio = prepararEvaluacion(datos, materias.filter((m) => inscritas.has(m.id)));
  if (alcance === 'propio') {
    const propias = new Set((inscripcion?.materias ?? []).filter((m) => m.docenteId === usuarioActual().id).map((m) => m.materia));
    const orden = materias.map((m) => m.id);
    limpio.calificaciones = calificacionesDelDocente(limpio.calificaciones, actual?.calificaciones ?? [], propias)
      .sort((a, b) => orden.indexOf(a.materia) - orden.indexOf(b.materia));
  }
  const fuera = await acreditadasFuera(estudianteId, cicloId);
  const nombreMateria = (id) => materias.find((m) => m.id === id)?.nombre ?? id;
  exigirNoAcreditadas(limpio.calificaciones.map((c) => c.materia), fuera, nombreMateria);
  if (!esSuperusuario()) {
    const [plan, clases] = await Promise.all([leerPlan(cicloId), clasesDelCiclo(cicloId)]);
    const anteriores = actual?.calificaciones ?? [];
    limpio.calificaciones
      .filter((c) => anteriores.find((a) => a.materia === c.materia)?.calificacion !== c.calificacion)
      .forEach((c) => {
        const clase = clases.find((x) => x.materia === c.materia && x.alumnos.includes(estudianteId));
        const examen = clase ? plan.registros.filter((r) => deClase(clase)(r) && r.criterio === CRITERIO_EXAMEN) : [];
        exigirExamenParaActa(clase, examen, estudianteId, nombreMateria(c.materia));
      });
  }
  const sugeridas = await sugeridasDelEstudiante(cicloId, estudianteId);
  limpio.calificaciones = aplicarSugeridas(limpio.calificaciones, actual?.calificaciones ?? [], (m) => sugeridas.get(m) ?? null, nombreMateria);
  let evaluacion;
  if (actual) {
    exigirVersion(actual, version);
    evaluacion = registroEditado(actual, limpio);
  } else {
    const ahora = new Date().toISOString();
    evaluacion = { id, estudianteId, cicloId, ...limpio, version: 1, creadoEn: ahora, creadoPor: usuarioActual().id, modificadoEn: ahora };
  }
  await guardar(STORE_EVALUACIONES, evaluacion);
  return conPromedio(evaluacion, [...inscritas].filter((m) => !fuera.has(m)).length);
}

export async function listarReportes() {
  return ordenarReportes(await obtenerTodos(STORE_REPORTES));
}

export async function crearReporte(datos) {
  exigirEscritura('bitacora');
  if (!datos || typeof datos !== 'object') throw new ApiError('VALIDACION', 'Faltan los datos del reporte.');
  const estudiante = await exigirExistente(STORE_ESTUDIANTES, datos.estudianteId, 'El estudiante no existe.');
  if (estudiante.activo === false) throw new ApiError('VALIDACION', 'No se pueden levantar reportes a un estudiante inactivo.');
  const fecha = validarFechaReporte(datos.fecha, hoyServidor());
  const limpio = prepararRegistro('reporte', datos, await listarCatalogos());
  const registro = {
    id: crypto.randomUUID(),
    estudianteId: datos.estudianteId,
    fecha,
    ...limpio,
    cicloId: cicloDeFecha(fecha, await listarCiclos()),
    creadoEn: new Date().toISOString(),
    creadoPor: usuarioActual().id,
  };
  await guardar(STORE_REPORTES, registro);
  return registro;
}

async function materiasDelEstudiante(estudianteId) {
  const estudiante = await exigirExistente(STORE_ESTUDIANTES, estudianteId, 'El estudiante no existe.');
  const grupo = await exigirExistente(STORE_GRUPOS, estudiante.grupo, 'El estudiante no tiene un grupo válido.');
  const { materias = [] } = await listarCatalogos();
  return materias.filter((m) => m.programaEducativo === grupo.programaEducativo);
}

async function prepararKardex(estudianteId, datos, idActual) {
  const permitidas = await materiasDelEstudiante(estudianteId);
  const limpio = prepararCalificacionKardex(datos, permitidas);
  const nombre = permitidas.find((m) => m.id === limpio.materia).nombre;
  const registros = await obtenerTodos(STORE_KARDEX);
  validarMateriaKardexUnica(registros, estudianteId, limpio.materia, nombre, idActual);
  const [evaluaciones, ciclos] = await Promise.all([obtenerTodos(STORE_EVALUACIONES), obtenerTodos(STORE_CICLOS)]);
  exigirNoAcreditadas([limpio.materia], materiasAcreditadas(estudianteId, registros, evaluaciones, ciclos, { excluirRegistroId: idActual, recuperadas: await recuperadasDe(estudianteId) }), () => nombre);
  return limpio;
}

export async function listarCalificacionesKardex() {
  return obtenerTodos(STORE_KARDEX);
}

export async function crearCalificacionKardex(datos) {
  exigirEscritura('kardex');
  if (!datos || typeof datos !== 'object') throw new ApiError('VALIDACION', 'Faltan los datos de la calificación.');
  const limpio = await prepararKardex(datos.estudianteId, datos);
  const registro = nuevoRegistro({ estudianteId: datos.estudianteId, ...limpio });
  await guardar(STORE_KARDEX, registro);
  return registro;
}

export async function editarCalificacionKardex(id, version, cambios) {
  exigirEscritura('kardex');
  const actual = await exigirExistente(STORE_KARDEX, id, 'La calificación no existe.');
  exigirVersion(actual, version);
  const limpio = await prepararKardex(actual.estudianteId, { ...actual, ...cambios }, id);
  const registro = registroEditado(actual, limpio);
  await guardar(STORE_KARDEX, registro);
  return registro;
}

export async function eliminarCalificacionKardex(id) {
  return eliminar(STORE_KARDEX, id, 'kardex');
}

async function cargarAcademico() {
  const [registros, evaluaciones, ciclos, estudiantes, inscripciones, cursos, { materias = [] }] = await Promise.all([
    obtenerTodos(STORE_KARDEX), obtenerTodos(STORE_EVALUACIONES), obtenerTodos(STORE_CICLOS),
    obtenerTodos(STORE_ESTUDIANTES), obtenerTodos(STORE_INSCRIPCIONES), obtenerTodos(STORE_CURSOS), listarCatalogos(),
  ]);
  return { registros, evaluaciones, ciclos, estudiantes, inscripciones, cursos, materias };
}

function kardexDe(id, d, cursos = d.cursos) {
  const estudiante = d.estudiantes.find((e) => e.id === id);
  const inscritasDe = (cicloId) => (inscripcionDeEstudiante(d.inscripciones, cicloId, estudiante)?.materias ?? []).map((m) => m.materia);
  return armarKardex(id, d.registros, d.evaluaciones, d.ciclos, d.materias, inscritasDe, recuperacionesDe(id, cursos));
}

export async function listarKardex() {
  const d = await cargarAcademico();
  const ids = new Set([...d.registros.map((r) => r.estudianteId), ...d.evaluaciones.map((e) => e.estudianteId)]);
  return [...ids].map((id) => kardexDe(id, d)).filter((k) => k.totalMaterias > 0);
}

function obligatoriosDe(curso, d) {
  if (!curso.materia) return [];
  const otros = d.cursos.filter((c) => c.id !== curso.id);
  return d.estudiantes.filter((e) => e.activo !== false && filaReprobada(kardexDe(e.id, d, otros), curso.materia)).map((e) => e.id);
}

async function entregarCursos(d) {
  const { semanasCiclo = [] } = await listarCatalogos();
  const hoy = hoyServidor();
  return ordenarCursos(d.cursos).map((c) => {
    const guardado = d.ciclos.find((x) => x.id === c.cicloId);
    const ciclo = guardado ? cicloConDerivados(guardado, semanasCiclo, hoy) : null;
    return cursoConDerivados(c, ciclo, obligatoriosDe(c, d));
  });
}

async function entregarCurso(id) {
  return (await entregarCursos(await cargarAcademico())).find((c) => c.id === id);
}

export async function listarCursos() {
  return entregarCursos(await cargarAcademico());
}

async function cicloDeCurso(curso) {
  return curso.cicloId ? obtener(STORE_CICLOS, curso.cicloId) : null;
}

async function cursoModificable(id, version) {
  const actual = await exigirExistente(STORE_CURSOS, id, 'El curso no existe.');
  exigirVersion(actual, version);
  if (!esSuperusuario()) exigirCursoModificable(await cicloDeCurso(actual));
  return actual;
}

function rastroTI() {
  return { modificadoPorTI: { en: new Date().toISOString(), por: usuarioActual().id } };
}

async function datosParaCurso(idPropio) {
  const [{ materias = [] }, personal, cursos] = await Promise.all([listarCatalogos(), obtenerTodos(STORE_PERSONAL), obtenerTodos(STORE_CURSOS)]);
  return { materias, personal, otros: cursos.filter((c) => c.id !== idPropio) };
}

export async function crearCurso(datos) {
  exigirEscritura('cursos');
  const ciclos = await listarCiclos();
  const personalizada = esSuperusuario() && !!datos?.fecha;
  const destino = personalizada ? fechaDeCurso(datos.fecha, ciclos) : { fecha: null, cicloId: cicloParaCurso(ciclos).id };
  const limpio = prepararCurso(datos, { ...(await datosParaCurso(null)), cicloId: destino.cicloId });
  const curso = nuevoRegistro({ ...limpio, ...destino, ...(personalizada ? rastroTI() : {}), voluntarios: [], acreditados: [] });
  await guardar(STORE_CURSOS, curso);
  return entregarCurso(curso.id);
}

export async function editarCurso(id, version, cambios) {
  exigirEscritura('cursos');
  const actual = await cursoModificable(id, version);
  const personalizada = esSuperusuario() && !!cambios?.fecha;
  const destino = personalizada ? fechaDeCurso(cambios.fecha, await listarCiclos()) : { fecha: actual.fecha ?? null, cicloId: actual.cicloId };
  const limpio = prepararCurso({ ...actual, ...cambios }, { ...(await datosParaCurso(id)), cicloId: destino.cicloId });
  let curso = registroEditado(actual, { ...limpio, ...destino, ...(personalizada ? rastroTI() : {}) });
  const inscritos = new Set([...obligatoriosDe(curso, await cargarAcademico()), ...curso.voluntarios]);
  curso = { ...curso, acreditados: curso.acreditados.filter((e) => inscritos.has(e)) };
  await guardar(STORE_CURSOS, curso);
  return entregarCurso(id);
}

export async function eliminarCurso(id) {
  exigirEscritura('cursos');
  const actual = await exigirExistente(STORE_CURSOS, id, 'El curso no existe.');
  if (!esSuperusuario()) exigirCursoModificable(await cicloDeCurso(actual));
  if (actual.acreditados.length > 0 && !esSuperusuario()) throw new ApiError('EN_USO', 'No se puede eliminar: el curso ya tiene alumnos acreditados.');
  return eliminar(STORE_CURSOS, id, 'cursos');
}

export async function inscribirEnCurso(id, version, estudianteId) {
  exigirEscritura('cursos');
  const actual = await cursoModificable(id, version);
  const estudiante = await exigirExistente(STORE_ESTUDIANTES, estudianteId, 'El estudiante no existe.');
  if (estudiante.activo === false && !esSuperusuario()) throw new ApiError('VALIDACION', 'No se puede inscribir a un estudiante inactivo.');
  if (obligatoriosDe(actual, await cargarAcademico()).includes(estudianteId)) throw new ApiError('VALIDACION', 'El estudiante ya está inscrito como obligatorio.');
  if (actual.voluntarios.includes(estudianteId)) throw new ApiError('VALIDACION', 'El estudiante ya está inscrito.');
  await guardar(STORE_CURSOS, registroEditado(actual, { voluntarios: [...actual.voluntarios, estudianteId] }));
  return entregarCurso(id);
}

export async function quitarDeCurso(id, version, estudianteId) {
  exigirEscritura('cursos');
  const actual = await cursoModificable(id, version);
  if (!actual.voluntarios.includes(estudianteId)) throw new ApiError('VALIDACION', 'Solo se pueden quitar alumnos voluntarios.');
  await guardar(STORE_CURSOS, registroEditado(actual, {
    voluntarios: actual.voluntarios.filter((e) => e !== estudianteId),
    acreditados: actual.acreditados.filter((e) => e !== estudianteId),
  }));
  return entregarCurso(id);
}

export async function marcarAcreditado(id, version, estudianteId, acreditado) {
  exigirEscritura('cursos');
  const actual = await cursoModificable(id, version);
  if (typeof acreditado !== 'boolean') throw new ApiError('VALIDACION', 'Indica si el alumno acreditó.');
  const inscritos = new Set([...obligatoriosDe(actual, await cargarAcademico()), ...actual.voluntarios]);
  if (!inscritos.has(estudianteId)) throw new ApiError('VALIDACION', 'El estudiante no está inscrito en el curso.');
  const sin = actual.acreditados.filter((e) => e !== estudianteId);
  await guardar(STORE_CURSOS, registroEditado(actual, { acreditados: acreditado ? [...sin, estudianteId] : sin }));
  return entregarCurso(id);
}

export async function emitirConstancias(id, destinatarios) {
  exigirEscritura('cursos');
  const actual = await exigirExistente(STORE_CURSOS, id, 'El curso no existe.');
  if (!Array.isArray(destinatarios) || destinatarios.length === 0) throw new ApiError('VALIDACION', 'Indica para quién son las constancias.');
  const superusuario = esSuperusuario();
  destinatarios.forEach((d) => {
    if (d !== 'docente' && !actual.acreditados.includes(d) && !superusuario) {
      throw new ApiError('VALIDACION', 'Solo se emite constancia a los alumnos que acreditaron el curso.');
    }
  });
  const otros = (await obtenerTodos(STORE_CURSOS)).filter((c) => c.id !== id);
  const curso = { ...actual, folios: { ...(actual.folios ?? {}) } };
  const ahora = new Date().toISOString();
  destinatarios.forEach((d) => {
    const clave = d === 'docente' ? `docente:${actual.docenteId}` : d;
    if (curso.folios[clave]) return;
    curso.folios[clave] = { folio: folioSiguiente(curso, [...otros, curso]), emitidoEn: ahora, emitidoPor: usuarioActual().id };
  });
  await guardar(STORE_CURSOS, registroEditado(curso, {}));
  return entregarCurso(id);
}

export async function listarMenciones() {
  return obtenerTodos(STORE_MENCIONES);
}

export async function otorgarMencion(datos) {
  exigirRol([ROL_ADMINISTRADOR_TI, 'coordinador-educativo'], 'Solo el Administrador TI y el Coordinador educativo otorgan menciones honoríficas.');
  const estudiante = await exigirExistente(STORE_ESTUDIANTES, datos?.estudianteId, 'El estudiante no existe.');
  if (!esSuperusuario()) exigirPromedioMencion(kardexDe(estudiante.id, await cargarAcademico()).promedioGeneral);
  const registro = nuevoRegistro(prepararMencion(datos, estudiante, await obtenerTodos(STORE_MENCIONES)));
  await guardar(STORE_MENCIONES, registro);
  return registro;
}

export async function revocarMencion(id) {
  exigirRol([ROL_ADMINISTRADOR_TI, 'coordinador-educativo'], 'Solo el Administrador TI y el Coordinador educativo revocan menciones honoríficas.');
  await exigirExistente(STORE_MENCIONES, id, 'La mención no existe.');
  return eliminar(STORE_MENCIONES, id, 'kardex');
}

async function leerReglasAsistencia() {
  const guardado = await obtener(STORE_UNICOS, CLAVE_ASISTENCIA);
  if (guardado) return guardado;
  const nuevo = { clave: CLAVE_ASISTENCIA, protocoloIngreso: true, desde: hoyServidor() };
  await guardar(STORE_UNICOS, nuevo);
  return nuevo;
}

async function leerPlan(cicloId) {
  const [criterios, registros, sinTarea, programacion, asistencia, reglasAsistencia, ciclos] = await Promise.all([
    leerPestana(PESTANA_CRITERIOS, COLUMNAS_CRITERIOS),
    cicloId ? leerPestana(pestanaRegistros(cicloId), COLUMNAS_REGISTROS) : [],
    cicloId ? leerPestana(pestanaSinTarea(cicloId), COLUMNAS_SIN_TAREA) : [],
    cicloId ? leerPestana(pestanaProgramacion(cicloId), COLUMNAS_PROGRAMACION) : [],
    cicloId ? leerPestana(pestanaAsistencia(cicloId), COLUMNAS_ASISTENCIA) : [],
    leerReglasAsistencia(),
    listarCiclos(),
  ]);
  return { criterios, registros, sinTarea, programacion, asistencia, reglasAsistencia, ciclo: ciclos.find((c) => c.id === cicloId) ?? null };
}

async function clasesDelCiclo(cicloId) {
  const [inscripciones, estudiantes] = await Promise.all([obtenerTodos(STORE_INSCRIPCIONES), obtenerTodos(STORE_ESTUDIANTES)]);
  const delCiclo = inscripciones.filter((i) => i.cicloId === cicloId);
  const clases = new Map();
  delCiclo.forEach((i) => i.materias.filter((m) => m.docenteId).forEach((m) => {
    const id = `${i.grupoId}:${m.materia}:${m.docenteId}`;
    if (!clases.has(id)) clases.set(id, { id, grupoId: i.grupoId, materia: m.materia, docenteId: m.docenteId, dias: [...new Set((m.horario ?? []).map((b) => b.dia))], horario: m.horario ?? [], alumnos: [] });
  }));
  estudiantes.filter((e) => e.activo !== false).forEach((e) => {
    const propia = inscripcionDeEstudiante(delCiclo, cicloId, e);
    (propia?.materias ?? []).filter((m) => m.docenteId).forEach((m) => {
      clases.get(`${propia.grupoId}:${m.materia}:${m.docenteId}`)?.alumnos.push(e.id);
    });
  });
  return [...clases.values()];
}

const deClase = (clase) => (r) => r.grupoId === clase.grupoId && r.materia === clase.materia && r.docenteId === clase.docenteId;

function sugeridasDeClase(clase, plan, catalogos) {
  const criterios = criteriosEfectivos(plan.criterios, clase.docenteId, clase.materia);
  const registros = plan.registros.filter(deClase(clase));
  const sinTarea = plan.sinTarea.filter(deClase(clase));
  const faltasParaNP = (catalogos.reglasPlanTrabajo ?? []).find((r) => r.id === 'faltasParaNP')?.valor ?? null;
  return clase.alumnos.map((estudianteId) => ({
    claseId: clase.id,
    grupoId: clase.grupoId,
    materia: clase.materia,
    docenteId: clase.docenteId,
    ...calificacionSugerida({ criterios, registros, sinTarea, estudianteId, estatusCatalogo: catalogos.estatusEntrega ?? [], faltas: faltasDeClase(clase, plan, estudianteId), faltasParaNP }),
  }));
}

const asistenciaDeClase = (clase) => (f) => f.tipo === 'clase' && f.grupoId === clase.grupoId && f.materia === clase.materia;

function faltasDeClase(clase, plan, estudianteId) {
  if (!plan.ciclo || !plan.asistencia) return [];
  const fechas = fechasDeSesion(clase.dias, plan.ciclo, plan.reglasAsistencia?.desde);
  return faltasDeAlumno(fechas, plan.asistencia.filter(asistenciaDeClase(clase)), estudianteId, hoyServidor());
}

function plazosDe(clase, plan, ciclo) {
  const criterios = criteriosEfectivos(plan.criterios, clase.docenteId, clase.materia);
  return plazosDeClase(criterios, ciclo, plan.programacion.filter(deClase(clase)), clase.dias);
}

async function sugeridasDelEstudiante(cicloId, estudianteId) {
  const [plan, clases, catalogos] = await Promise.all([leerPlan(cicloId), clasesDelCiclo(cicloId), listarCatalogos()]);
  return new Map(clases.filter((c) => c.alumnos.includes(estudianteId))
    .flatMap((c) => sugeridasDeClase(c, plan, catalogos))
    .filter((s) => s.estudianteId === estudianteId)
    .map((s) => [s.materia, s.sugerida]));
}

function bitacoraDe(cicloId, evaluaciones, sugeridas, clases) {
  return evaluaciones.filter((e) => e.cicloId === cicloId).flatMap((e) => e.calificaciones.map((c) => {
    const clase = clases.find((x) => x.materia === c.materia && x.alumnos.includes(e.estudianteId));
    const actual = sugeridas.find((s) => s.estudianteId === e.estudianteId && s.materia === c.materia);
    const alGuardar = c.sugeridaAlGuardar ?? null;
    return {
      id: `${e.id}:${c.materia}`,
      estudianteId: e.estudianteId,
      materia: c.materia,
      grupoId: clase?.grupoId ?? null,
      docenteId: clase?.docenteId ?? null,
      oficial: c.calificacion,
      sugeridaAlGuardar: alGuardar,
      sugeridaActual: actual?.sugerida ?? null,
      motivo: c.motivo ?? '',
      capturadaPor: c.capturadaPor ?? null,
      capturadaEn: c.capturadaEn ?? null,
      difiere: alGuardar !== null && alGuardar !== c.calificacion,
    };
  }));
}

const ROLES_BITACORA = [ROL_ADMINISTRADOR_TI, 'coordinador-educativo'];

export async function listarPlanTrabajo(cicloId) {
  const alcance = alcanceLectura('planTrabajo');
  const yo = usuarioActual().id;
  const [plan, todasClases, catalogos, evaluaciones, ciclos] = await Promise.all([leerPlan(cicloId), clasesDelCiclo(cicloId), listarCatalogos(), obtenerTodos(STORE_EVALUACIONES), listarCiclos()]);
  const ciclo = ciclos.find((c) => c.id === cicloId);
  const plazos = new Map(todasClases.map((c) => [c.id, plazosDe(c, plan, ciclo)]));
  const sugeridas = todasClases.flatMap((c) => sugeridasDeClase(c, plan, catalogos));
  const propio = (docenteId) => alcance === 'todo' || docenteId === yo;
  let bitacora = null;
  try {
    exigirRol(ROLES_BITACORA, '');
    bitacora = bitacoraDe(cicloId, evaluaciones, sugeridas, todasClases);
  } catch {
    bitacora = null;
  }
  return {
    cicloId,
    criterios: plan.criterios.filter((f) => propio(f.docenteId)).map(({ docente, actualizado, ...f }) => ({ ...f, tipo: f.tipo || 'normal', cantidad: f.cantidad === '' ? null : f.cantidad, justificable: esJustificable(f), entregaProgramada: esEntregaProgramada(f), semanaInicio: semanaInicioDe(f) })),
    clases: todasClases.filter((c) => propio(c.docenteId)).map(({ dias, horario, ...c }) => ({ ...c, diaEntrega: plazos.get(c.id).dia, diaPersonalizado: plazos.get(c.id).diaPersonalizado })),
    programacion: todasClases.filter((c) => propio(c.docenteId)).flatMap((c) => plazos.get(c.id).casillas.map((p) => ({ docenteId: c.docenteId, grupoId: c.grupoId, materia: c.materia, ...p }))),
    registros: plan.registros.filter((r) => propio(r.docenteId))
      .map(({ docenteId, grupoId, materia, criterio, numero, estudianteId, estatus, aciertos, fecha, capturadaPor }) => ({ docenteId, grupoId, materia, criterio, numero, estudianteId, estatus, aciertos: aciertos === '' ? null : aciertos, fecha, capturadaPor })),
    sinTarea: plan.sinTarea.filter((s) => propio(s.docenteId)).map(({ docenteId, grupoId, materia, criterio, numero }) => ({ docenteId, grupoId, materia, criterio, numero })),
    sugeridas: sugeridas.filter((s) => propio(s.docenteId)),
    rendimiento: rendimientoDe(sugeridas.filter((s) => propio(s.docenteId))),
    bitacora,
    asistencia: plan.asistencia.filter((f) => f.tipo === 'ingreso' || propio(f.docenteId))
      .map(({ tipo, fecha, estudianteId, grupoId, materia, docenteId, estatus, confirmacion, solicitadoEn, manual, motivo }) => ({ tipo, fecha, estudianteId, grupoId, materia, docenteId, estatus, confirmacion, solicitadoEn, manual: !!manual, motivo })),
    protocoloIngreso: plan.reglasAsistencia.protocoloIngreso !== false,
  };
}

function nombreDe(persona) {
  return persona ? [persona.nombre, persona.primerApellido, persona.segundoApellido].filter(Boolean).join(' ') : '';
}

export async function guardarCriterios(docenteId, alcance, version, criterios) {
  exigirEscritura('planTrabajo');
  const persona = await obtener(STORE_PERSONAL, docenteId);
  exigirDocente(persona);
  const { materias = [] } = await listarCatalogos();
  const filas = await leerPestana(PESTANA_CRITERIOS, COLUMNAS_CRITERIOS);
  validarAlcanceCriterios(alcance, materias, filas, docenteId);
  const actuales = filas.filter((f) => f.docenteId === docenteId && f.alcance === alcance);
  const versionActual = actuales[0]?.version ?? null;
  exigirVersion({ version: versionActual }, version);
  const limpios = prepararCriterios(criterios);
  const ciclos = await listarCiclos();
  const cicloEnCurso = ciclos.find((c) => c.iniciado && !c.cerrado) ?? null;
  const anteriores = criteriosEfectivos(filas, docenteId, alcance);
  const porTI = exigirSemanasInicioFijas(anteriores, limpios, cicloEnCurso, esSuperusuario());
  const ahora = new Date().toISOString();
  const nuevas = limpios.map((c) => ({
    docenteId, docente: nombreDe(persona), alcance, tipo: c.tipo, criterio: c.nombre, porcentaje: c.porcentaje, cantidad: c.cantidad, justificable: c.justificable, entregaProgramada: c.entregaProgramada, semanaInicio: c.semanaInicio ?? '', version: (versionActual ?? 0) + 1, actualizado: ahora, modificadoPorTI: porTI ? `${ahora} ${usuarioActual().id}` : '',
  }));
  await escribirPestana(PESTANA_CRITERIOS, COLUMNAS_CRITERIOS, [...filas.filter((f) => !(f.docenteId === docenteId && f.alcance === alcance)), ...nuevas]);
  return nuevas.map(({ docente: _, actualizado, modificadoPorTI, ...f }) => f);
}

export async function eliminarExcepcionCriterios(docenteId, alcance) {
  exigirEscritura('planTrabajo');
  if (alcance === ALCANCE_GLOBAL) throw new ApiError('VALIDACION', 'Los criterios globales no se eliminan: modifícalos.');
  const filas = await leerPestana(PESTANA_CRITERIOS, COLUMNAS_CRITERIOS);
  if (!filas.some((f) => f.docenteId === docenteId && f.alcance === alcance)) throw new ApiError('NO_ENCONTRADO', 'La excepción no existe.');
  await escribirPestana(PESTANA_CRITERIOS, COLUMNAS_CRITERIOS, filas.filter((f) => !(f.docenteId === docenteId && f.alcance === alcance)));
  return { docenteId, alcance };
}

async function claseParaEscribir(cicloId, datos) {
  const ciclo = (await listarCiclos()).find((c) => c.id === cicloId);
  if (!ciclo) throw new ApiError('NO_ENCONTRADO', 'El ciclo escolar no existe.');
  exigirCicloDelPlan(ciclo);
  const docente = docenteDelPlan(datos?.docenteId);
  const clase = (await clasesDelCiclo(cicloId)).find((c) => c.grupoId === datos?.grupoId && c.materia === datos?.materia && c.docenteId === docente);
  if (!clase) throw new ApiError('PERMISO_DENEGADO', 'El docente no imparte esa materia a ese grupo en el ciclo.');
  return { ciclo, docente, clase };
}

export async function marcarSinTarea(cicloId, datos) {
  const { docente, clase } = await claseParaEscribir(cicloId, datos);
  const plan = await leerPlan(cicloId);
  const propias = plan.sinTarea.filter(deClase(clase));
  const limpio = prepararSinTarea(datos, criteriosEfectivos(plan.criterios, docente, clase.materia), propias, plan.registros.filter(deClase(clase)));
  const misma = (s) => deClase(clase)(s) && s.criterio === limpio.criterio && s.numero === limpio.numero;
  const resto = plan.sinTarea.filter((s) => !misma(s));
  const fila = { docenteId: docente, grupoId: clase.grupoId, materia: clase.materia, criterio: limpio.criterio, numero: limpio.numero, capturadaPor: usuarioActual().id, actualizado: new Date().toISOString() };
  await escribirPestana(pestanaSinTarea(cicloId), COLUMNAS_SIN_TAREA, limpio.sinTarea ? [...resto, fila] : resto);
  return { docenteId: docente, grupoId: clase.grupoId, materia: clase.materia, criterio: limpio.criterio, numero: limpio.numero, sinTarea: limpio.sinTarea };
}

async function claseParaCoordinar(cicloId, datos) {
  exigirRol(ROLES_BITACORA, 'Solo Coordinación programa el plan de trabajo.');
  const ciclo = (await listarCiclos()).find((c) => c.id === cicloId);
  if (!ciclo) throw new ApiError('NO_ENCONTRADO', 'El ciclo escolar no existe.');
  exigirCicloDelPlan(ciclo);
  const clase = (await clasesDelCiclo(cicloId)).find((c) => c.grupoId === datos?.grupoId && c.materia === datos?.materia && c.docenteId === datos?.docenteId);
  if (!clase) throw new ApiError('NO_ENCONTRADO', 'La clase no existe en el ciclo.');
  return { ciclo, clase, docente: clase.docenteId };
}

export async function programarCasilla(cicloId, datos) {
  const { ciclo, docente, clase } = await claseParaCoordinar(cicloId, datos);
  const plan = await leerPlan(cicloId);
  const criterios = criteriosEfectivos(plan.criterios, docente, clase.materia);
  const plazo = plazosDe(clase, plan, ciclo).casillas.find((p) => p.criterio === datos?.criterio && p.numero === datos?.numero);
  const limpio = prepararProgramacion(datos, criterios, plazo, ciclo, hoyServidor(), esSuperusuario());
  const misma = (p) => deClase(clase)(p) && p.criterio === limpio.criterio && p.numero === limpio.numero;
  const fila = { docenteId: docente, grupoId: clase.grupoId, materia: clase.materia, criterio: limpio.criterio, numero: limpio.numero, semana: limpio.semana, dia: '', capturadaPor: usuarioActual().id, actualizado: new Date().toISOString() };
  await escribirPestana(pestanaProgramacion(cicloId), COLUMNAS_PROGRAMACION, [...plan.programacion.filter((p) => !misma(p)), fila]);
  return { docenteId: docente, grupoId: clase.grupoId, materia: clase.materia, ...limpio };
}

export async function programarDiaEntrega(cicloId, datos) {
  const { clase } = await claseParaCoordinar(cicloId, datos);
  if (datos.dia !== null && (!Number.isInteger(datos.dia) || datos.dia < 0 || datos.dia > 6)) throw new ApiError('VALIDACION', 'El día de entrega va de 0 (domingo) a 6 (sábado).');
  const plan = await leerPlan(cicloId);
  const esDia = (p) => deClase(clase)(p) && p.criterio === '';
  const resto = plan.programacion.filter((p) => !esDia(p));
  const fila = { docenteId: clase.docenteId, grupoId: clase.grupoId, materia: clase.materia, criterio: '', numero: '', semana: '', dia: datos.dia, capturadaPor: usuarioActual().id, actualizado: new Date().toISOString() };
  await escribirPestana(pestanaProgramacion(cicloId), COLUMNAS_PROGRAMACION, datos.dia === null ? resto : [...resto, fila]);
  return { grupoId: clase.grupoId, materia: clase.materia, docenteId: clase.docenteId, dia: datos.dia };
}

export async function registrarEntregas(cicloId, datos) {
  const { ciclo, docente, clase } = await claseParaEscribir(cicloId, datos);
  const plan = await leerPlan(cicloId);
  const catalogos = await listarCatalogos();
  const preparado = prepararEntregas(datos, criteriosEfectivos(plan.criterios, docente, clase.materia), ciclo, clase.alumnos, catalogos.estatusEntrega ?? [], hoyServidor(), plan.sinTarea.filter(deClase(clase)));
  const previos = plan.registros.filter((r) => deClase(clase)(r) && r.criterio === preparado.criterio && r.numero === preparado.numero);
  let rastro = '';
  let limpio = preparado;
  const plazo = preparado.examen ? null : plazosDe(clase, plan, ciclo).casillas.find((p) => p.criterio === preparado.criterio && p.numero === preparado.numero);
  if (esSuperusuario()) {
    if (plazo && (!plazo.abre || hoyServidor() < plazo.abre || hoyServidor() > plazo.cierra)) rastro = `${new Date().toISOString()} ${usuarioActual().id}`;
  } else limpio = exigirCasillaVigente(preparado, previos, plazo, hoyServidor());
  if (limpio.examen) {
    const semana = semanaDeExamenes(ciclo, catalogos.semanasCiclo ?? []);
    if (esSuperusuario()) {
      const dentro = semana && hoyServidor() >= semana.inicio && hoyServidor() <= semana.fin && limpio.fecha >= semana.inicio && limpio.fecha <= semana.fin;
      if (!dentro) rastro = `${new Date().toISOString()} ${usuarioActual().id}`;
    } else exigirVentanaExamen(semana, (ciclo.semanas ?? []).find((s) => s.numero === SEMANA_CIERRE), hoyServidor(), limpio.registros, previos);
  }
  const requerida = (catalogos.reglasPlanTrabajo ?? []).find((r) => r.id === 'asistenciaRequerida')?.valor === true;
  exigirAsistencia(requerida, new Set(), limpio.registros);
  const [estudiantes, grupos] = await Promise.all([obtenerTodos(STORE_ESTUDIANTES), obtenerTodos(STORE_GRUPOS)]);
  const ahora = new Date().toISOString();
  const grupo = grupos.find((g) => g.id === clase.grupoId)?.nombre ?? '';
  const tocados = new Set(limpio.registros.map((r) => r.estudianteId));
  const mismaCasilla = (r) => deClase(clase)(r) && r.criterio === limpio.criterio && r.numero === limpio.numero;
  const filas = limpio.registros.map((r) => {
    const e = estudiantes.find((x) => x.id === r.estudianteId);
    return {
      docenteId: docente, grupoId: clase.grupoId, materia: clase.materia, criterio: limpio.criterio, numero: limpio.numero,
      estudianteId: r.estudianteId, matricula: e?.matricula ?? '', alumno: nombreDe(e), grupo, estatus: r.estatus, aciertos: r.aciertos, fecha: limpio.fecha, capturadaPor: usuarioActual().id, modificadoPorTI: rastro, actualizado: ahora,
    };
  });
  const conservados = plan.registros.filter((r) => !mismaCasilla(r) || !tocados.has(r.estudianteId));
  await escribirPestana(pestanaRegistros(cicloId), COLUMNAS_REGISTROS, [...conservados, ...filas]);
  return filas.map(({ matricula, alumno, grupo: _, actualizado, modificadoPorTI, ...r }) => r);
}

async function boletasDelEstudiante(alumno, ciclos, inscripciones) {
  const evaluaciones = (await obtenerTodos(STORE_EVALUACIONES)).filter((e) => e.estudianteId === alumno.id);
  const boletas = [];
  for (const ciclo of ciclos.filter((c) => c.cerrado && c.iniciado)) {
    const evaluacion = evaluaciones.find((e) => e.cicloId === ciclo.id);
    const inscripcion = inscripcionDeEstudiante(inscripciones, ciclo.id, alumno);
    if (!evaluacion || !inscripcion) continue;
    const fuera = await acreditadasFuera(alumno.id, ciclo.id);
    const materias = inscripcion.materias.filter((m) => !fuera.has(m.materia));
    boletas.push({
      cicloId: ciclo.id,
      anio: Number(ciclo.id.slice(0, 4)),
      calificaciones: materias.map((m) => ({ materia: m.materia, calificacion: evaluacion.calificaciones.find((c) => c.materia === m.materia)?.calificacion ?? null })),
      promedio: Math.round(conPromedio(evaluacion, materias.length).promedio * 100) / 100,
      observaciones: evaluacion.observaciones ?? '',
    });
  }
  return boletas.sort((a, b) => b.cicloId.localeCompare(a.cicloId));
}

export async function miEspacioEstudiante() {
  const yo = exigirEstudiante();
  const alumno = await obtener(STORE_ESTUDIANTES, yo);
  if (!alumno || alumno.activo === false) throw new ApiError('PERMISO_DENEGADO', 'Tu registro de estudiante no está activo.');
  const hoy = hoyServidor();
  const [ciclos, inscripciones, personal, catalogos, grupo] = await Promise.all([listarCiclos(), obtenerTodos(STORE_INSCRIPCIONES), obtenerTodos(STORE_PERSONAL), listarCatalogos(), obtener(STORE_GRUPOS, alumno.grupo)]);
  const ciclo = cicloDelEstudiante(ciclos, hoy);
  const boletas = () => boletasDelEstudiante(alumno, ciclos, inscripciones);
  const datos = { estudiante: { id: alumno.id, nombre: [alumno.nombre, alumno.primerApellido].filter(Boolean).join(' '), grupo: grupo?.nombre ?? '', cuatrimestre: alumno.cuatrimestre ?? 1, matricula: alumno.matricula }, ciclo: null, clases: [], rendimiento: null, boletas: [] };
  if (!ciclo) return { ...datos, boletas: await boletas() };
  datos.ciclo = { id: ciclo.id, estado: ciclo.estado, cerrado: !!ciclo.cerrado, semanaActual: ciclo.semanaActual?.nombre ?? null, fechaInicio: ciclo.fechaInicio, fechaFin: ciclo.fechaFin, semanas: ciclo.semanas ?? [], periodosVacacionales: ciclo.periodosVacacionales ?? [], asuetos: ciclo.asuetos ?? [] };
  const inscripcion = inscripcionDeEstudiante(inscripciones.filter((i) => i.cicloId === ciclo.id), ciclo.id, alumno);
  if (!inscripcion) return { ...datos, boletas: await boletas() };
  const horas = new Map((catalogos.horasClase ?? []).map((h) => [h.id, h]));
  const plan = await leerPlan(ciclo.id);
  datos.clases = inscripcion.materias.map((m) => {
    const clase = { grupoId: inscripcion.grupoId, materia: m.materia, docenteId: m.docenteId, dias: [...new Set((m.horario ?? []).map((b) => b.dia))] };
    const horario = (m.horario ?? []).map((b) => ({ dia: b.dia, hora: horas.get(b.hora)?.nombre ?? '', inicio: horas.get(b.hora)?.inicio ?? '', fin: horas.get(b.hora)?.fin ?? '' }))
      .sort((a, b) => a.dia - b.dia || a.inicio.localeCompare(b.inicio));
    const avance = m.docenteId
      ? avanceDelAlumno(criteriosEfectivos(plan.criterios, m.docenteId, m.materia), plazosDe(clase, plan, ciclo).casillas, plan.registros.filter(deClase(clase)), plan.sinTarea.filter(deClase(clase)), alumno.id, hoy)
      : [];
    const filasClase = plan.asistencia.filter(asistenciaDeClase(clase));
    const sesiones = fechasDeSesion(clase.dias, ciclo, plan.reglasAsistencia.desde).map((fecha) => ({ fecha, estado: estadoDeSesion(fecha, filasClase, alumno.id, hoy) }));
    const solicitudHoy = filasClase.find((f) => f.fecha === hoy && f.estudianteId === alumno.id);
    return { materia: m.materia, docente: nombreParaEstudiante(personal.find((p) => p.id === m.docenteId)), horario, avance, sesiones, solicitudHoy: solicitudHoy ? { estatus: solicitudHoy.estatus, confirmacion: solicitudHoy.confirmacion } : null };
  });
  const ingresoHoy = plan.asistencia.find((f) => f.tipo === 'ingreso' && f.fecha === hoy && f.estudianteId === alumno.id);
  datos.asistencia = { protocoloIngreso: plan.reglasAsistencia.protocoloIngreso !== false, ingresoHoy: ingresoHoy ? { estatus: ingresoHoy.estatus, confirmacion: ingresoHoy.confirmacion } : null };
  const propias = (await clasesDelCiclo(ciclo.id)).filter((c) => c.alumnos.includes(alumno.id))
    .flatMap((c) => sugeridasDeClase(c, plan, catalogos)).filter((s) => s.estudianteId === alumno.id);
  const rendimiento = rendimientoDe(propias);
  datos.rendimiento = rendimiento ? { nivel: rendimiento.nivel } : null;
  datos.boletas = await boletasDelEstudiante(alumno, ciclos, inscripciones);
  return datos;
}

export async function obtenerReglasAsistencia() {
  const { clave, ...reglas } = await leerReglasAsistencia();
  return reglas;
}

export async function cambiarProtocoloAsistencia(activo) {
  exigirRol(ROL_ADMINISTRADOR_TI, 'Solo el Administrador TI activa o desactiva el protocolo de ingreso y salida.');
  if (typeof activo !== 'boolean') throw new ApiError('VALIDACION', 'Indica si el protocolo queda activo.');
  const actual = await leerReglasAsistencia();
  const nuevo = { ...actual, protocoloIngreso: activo, modificadoPorTI: { en: new Date().toISOString(), por: usuarioActual().id } };
  await guardar(STORE_UNICOS, nuevo);
  const { clave, ...reglas } = nuevo;
  return reglas;
}

async function contextoDelEstudiante() {
  const yo = exigirEstudiante();
  const alumno = await obtener(STORE_ESTUDIANTES, yo);
  if (!alumno || alumno.activo === false) throw new ApiError('PERMISO_DENEGADO', 'Tu registro de estudiante no está activo.');
  const hoy = hoyServidor();
  const [ciclos, inscripciones, catalogos] = await Promise.all([listarCiclos(), obtenerTodos(STORE_INSCRIPCIONES), listarCatalogos()]);
  const ciclo = cicloDelEstudiante(ciclos, hoy);
  if (!ciclo || ciclo.estado !== 'en-curso') throw new ApiError('VALIDACION', 'No hay un ciclo escolar en curso.');
  if ((ciclo.asuetos ?? []).includes(hoy)) throw new ApiError('VALIDACION', 'Hoy es asueto: no hay clases.');
  const inscripcion = inscripcionDeEstudiante(inscripciones.filter((i) => i.cicloId === ciclo.id), ciclo.id, alumno);
  if (!inscripcion) throw new ApiError('VALIDACION', 'No tienes materias inscritas en el ciclo.');
  const horas = new Map((catalogos.horasClase ?? []).map((h) => [h.id, h]));
  const dia = diaDeHoy();
  const bloquesHoy = inscripcion.materias.flatMap((m) => (m.horario ?? [])
    .filter((b) => b.dia === dia)
    .map((b) => ({ materia: m.materia, docenteId: m.docenteId, inicio: horas.get(b.hora)?.inicio ?? '', fin: horas.get(b.hora)?.fin ?? '' })))
    .filter((b) => b.inicio)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  return { alumno, hoy, ciclo, inscripcion, bloquesHoy };
}

function filaAsistencia(base, alumno, extra) {
  return {
    tipo: base.tipo, fecha: base.fecha, estudianteId: alumno.id, matricula: alumno.matricula ?? '', alumno: nombreDe(alumno),
    grupoId: base.grupoId ?? '', materia: base.materia ?? '', docenteId: base.docenteId ?? '', estatus: base.estatus ?? '',
    confirmacion: CONFIRMACION_PENDIENTE, solicitadoEn: new Date().toISOString(), confirmadoPor: '', confirmadoEn: '', manual: '', motivo: '',
    ...extra,
  };
}

async function agregarFilasAsistencia(cicloId, nuevas, reemplaza = () => false) {
  const filas = await leerPestana(pestanaAsistencia(cicloId), COLUMNAS_ASISTENCIA);
  await escribirPestana(pestanaAsistencia(cicloId), COLUMNAS_ASISTENCIA, [...filas.filter((f) => !reemplaza(f)), ...nuevas]);
}

export async function registrarIngreso() {
  const { alumno, hoy, ciclo, inscripcion, bloquesHoy } = await contextoDelEstudiante();
  const reglas = await leerReglasAsistencia();
  if (reglas.protocoloIngreso === false) throw new ApiError('VALIDACION', 'El protocolo de ingreso al plantel no está activo.');
  if (bloquesHoy.length === 0) throw new ApiError('VALIDACION', 'Hoy no tienes clases.');
  const filas = await leerPestana(pestanaAsistencia(ciclo.id), COLUMNAS_ASISTENCIA);
  if (filas.some((f) => f.tipo === 'ingreso' && f.fecha === hoy && f.estudianteId === alumno.id)) throw new ApiError('VALIDACION', 'Ya registraste tu ingreso de hoy.');
  const primera = bloquesHoy[0];
  const estatus = estatusPorVentana(primera.inicio, minutosAhora(), 'El registro de ingreso');
  const fila = filaAsistencia({ tipo: 'ingreso', fecha: hoy, grupoId: inscripcion.grupoId, estatus }, alumno);
  await agregarFilasAsistencia(ciclo.id, [fila]);
  return { tipo: 'ingreso', fecha: hoy, estatus, confirmacion: fila.confirmacion };
}

export async function solicitarAsistencia(materia) {
  const { alumno, hoy, ciclo, inscripcion, bloquesHoy } = await contextoDelEstudiante();
  const reglas = await leerReglasAsistencia();
  const propios = bloquesHoy.filter((b) => b.materia === materia);
  if (propios.length === 0) throw new ApiError('VALIDACION', 'Esa materia no tiene clase hoy.');
  const filas = await leerPestana(pestanaAsistencia(ciclo.id), COLUMNAS_ASISTENCIA);
  const ingreso = filas.find((f) => f.tipo === 'ingreso' && f.fecha === hoy && f.estudianteId === alumno.id);
  if (reglas.protocoloIngreso !== false && !ingreso) throw new ApiError('VALIDACION', 'Primero registra tu ingreso al plantel: sin él no se pasa lista en el día.');
  if (filas.some((f) => f.tipo === 'clase' && f.fecha === hoy && f.estudianteId === alumno.id && f.materia === materia)) throw new ApiError('VALIDACION', 'Ya solicitaste tu asistencia de esta clase.');
  const ahora = minutosAhora();
  const actual = propios.find((b) => ahora >= minutosDeHora(b.inicio) && ahora < minutosDeHora(b.fin)) ?? propios.find((b) => ahora < minutosDeHora(b.inicio)) ?? propios[propios.length - 1];
  const inicio = inicioContinuo(propios, actual);
  let estatus = estatusPorVentana(inicio, ahora, 'El registro de asistencia');
  if (ingreso?.estatus === ASISTENCIA_RETARDO && inicio === bloquesHoy[0].inicio) estatus = ASISTENCIA_RETARDO;
  const fila = filaAsistencia({ tipo: 'clase', fecha: hoy, grupoId: inscripcion.grupoId, materia, docenteId: actual.docenteId, estatus }, alumno);
  await agregarFilasAsistencia(ciclo.id, [fila]);
  return { tipo: 'clase', fecha: hoy, materia, estatus, confirmacion: fila.confirmacion };
}

export async function registrarIngresoManual(cicloId, estudianteId, motivo) {
  exigirRol(ROLES_COORDINACION, 'Solo Coordinación registra un ingreso a mano.');
  const texto = String(motivo ?? '').trim();
  if (!texto) throw new ApiError('VALIDACION', 'Escribe el motivo del registro manual.');
  if (texto.length > 300) throw new ApiError('VALIDACION', 'El motivo admite hasta 300 caracteres.');
  const ciclo = (await listarCiclos()).find((c) => c.id === cicloId);
  if (!ciclo) throw new ApiError('NO_ENCONTRADO', 'El ciclo escolar no existe.');
  const alumno = await obtener(STORE_ESTUDIANTES, estudianteId);
  if (!alumno) throw new ApiError('NO_ENCONTRADO', 'El estudiante no existe.');
  const hoy = hoyServidor();
  const inscripcion = inscripcionDeEstudiante((await obtenerTodos(STORE_INSCRIPCIONES)).filter((i) => i.cicloId === cicloId), cicloId, alumno);
  const fila = filaAsistencia({ tipo: 'ingreso', fecha: hoy, grupoId: inscripcion?.grupoId ?? '', estatus: 'asistencia' }, alumno, {
    confirmacion: CONFIRMACION_CONFIRMADA, confirmadoPor: usuarioActual().id, confirmadoEn: new Date().toISOString(), manual: 'sí', motivo: texto,
  });
  await agregarFilasAsistencia(cicloId, [fila], (f) => f.tipo === 'ingreso' && f.fecha === hoy && f.estudianteId === estudianteId);
  return { tipo: 'ingreso', fecha: hoy, estudianteId, confirmacion: CONFIRMACION_CONFIRMADA };
}

export async function confirmarAsistencias(cicloId, datos) {
  const coordina = esSuperusuario() || (() => { try { exigirRol(ROLES_COORDINACION, ''); return true; } catch { return false; } })();
  const ciclo = (await listarCiclos()).find((c) => c.id === cicloId);
  if (!ciclo) throw new ApiError('NO_ENCONTRADO', 'El ciclo escolar no existe.');
  const docente = coordina ? datos?.docenteId : docenteDelPlan(datos?.docenteId);
  const clase = (await clasesDelCiclo(cicloId)).find((c) => c.grupoId === datos?.grupoId && c.materia === datos?.materia && c.docenteId === docente);
  if (!clase) throw new ApiError('PERMISO_DENEGADO', 'El docente no imparte esa materia a ese grupo en el ciclo.');
  const fecha = datos?.fecha;
  if (!coordina && fecha !== hoyServidor()) throw new ApiError('VALIDACION', 'El docente confirma la asistencia solo el día de la clase; después, Coordinación.');
  const decisiones = Array.isArray(datos?.decisiones) ? datos.decisiones : [];
  if (decisiones.length === 0) throw new ApiError('VALIDACION', 'No hay asistencias por confirmar.');
  const filas = await leerPestana(pestanaAsistencia(cicloId), COLUMNAS_ASISTENCIA);
  const ahora = new Date().toISOString();
  const yo = usuarioActual().id;
  const porAlumno = new Map(decisiones.map((d) => [d.estudianteId, d.confirmar === true]));
  const confirmados = new Set(decisiones.filter((d) => d.confirmar === true).map((d) => d.estudianteId));
  const actualizadas = filas.map((f) => {
    if (f.fecha !== fecha) return f;
    if (f.tipo === 'clase' && asistenciaDeClase(clase)(f) && porAlumno.has(f.estudianteId)) {
      return { ...f, confirmacion: porAlumno.get(f.estudianteId) ? CONFIRMACION_CONFIRMADA : CONFIRMACION_DENEGADA, confirmadoPor: yo, confirmadoEn: ahora };
    }
    if (f.tipo === 'ingreso' && confirmados.has(f.estudianteId) && f.confirmacion === CONFIRMACION_PENDIENTE) {
      return { ...f, confirmacion: CONFIRMACION_CONFIRMADA, confirmadoPor: yo, confirmadoEn: ahora };
    }
    return f;
  });
  await escribirPestana(pestanaAsistencia(cicloId), COLUMNAS_ASISTENCIA, actualizadas);
  return { fecha, confirmadas: confirmados.size, denegadas: decisiones.length - confirmados.size };
}
