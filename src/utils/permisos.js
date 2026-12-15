const MODULO_DE_VISTA = {
  grupos: 'matricula',
  personal: 'matricula',
  estudiantes: 'matricula',
};

const VISTAS_DE_RESPALDO = [
  'inicio', 'horarios', 'planEstudios', 'evaluaciones', 'kardex', 'estudiantes', 'grupos', 'personal',
  'bitacora', 'cursos', 'asistencia', 'planTrabajo',
];

export const ROL_DOCENTE = 'docente';
export const ROL_COORDINADOR = 'coordinador-educativo';
export const ROL_ADMINISTRADOR_TI = 'administrador-ti';

export function esAdministradorTI(rolesVigentes) {
  return rolesVigentes.includes(ROL_ADMINISTRADOR_TI);
}

export const ROL_ESTUDIANTE = 'estudiante';
export const ROL_SECRETARIO = 'secretario';
export const ROL_DIRECTOR = 'director';

export function esEstudiante(roles) {
  return roles.includes(ROL_ESTUDIANTE);
}

export function navegaCiclos(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DOCENTE && r !== ROL_ESTUDIANTE && r !== ROL_SECRETARIO);
}

export function navegaAnios(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DOCENTE && r !== ROL_ESTUDIANTE && r !== ROL_SECRETARIO);
}

export function imprimeHorarios(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DOCENTE && r !== ROL_DIRECTOR);
}

export function imprimeTemarios(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DIRECTOR && r !== ROL_SECRETARIO);
}

export function imprimePersonalizados(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DOCENTE && r !== ROL_DIRECTOR && r !== ROL_SECRETARIO);
}

export function veVistaPreviaKardex(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_DIRECTOR);
}

export function veTemarios(rolesVigentes) {
  return rolesVigentes.some((r) => r !== ROL_SECRETARIO);
}

export function esSoloSecretario(rolesVigentes) {
  return rolesVigentes.length > 0 && rolesVigentes.every((r) => r === ROL_SECRETARIO);
}

export function esSoloDocente(rolesVigentes) {
  return rolesVigentes.length > 0 && rolesVigentes.every((r) => r === ROL_DOCENTE);
}

export function moduloDeVista(vista) {
  return MODULO_DE_VISTA[vista] ?? vista;
}

export function primeraVistaPermitida(puede) {
  return VISTAS_DE_RESPALDO.find((vista) => puede(moduloDeVista(vista))) ?? null;
}

const ROLES_BOLETA = [ROL_ADMINISTRADOR_TI, ROL_COORDINADOR, 'administrador-escolar', 'secretario'];

export function veBoletas(rolesVigentes) {
  return rolesVigentes.some((r) => ROLES_BOLETA.includes(r));
}
