import NavegacionInferior from '../base/NavegacionInferior.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { esAdministradorTI, esEstudiante, moduloDeVista } from '../../utils/permisos.js';
import { SECCIONES_ESTUDIANTE, SECCIONES_MOVIL } from '../../utils/movil.js';
import { actaDisponibleParaDocente } from '../../utils/planTrabajo.js';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { esSoloDocente } from '../../utils/permisos.js';

export default function NavegacionMovil() {
  const { puede, rolesSesion, rolActivo } = useAuth();
  const { PLAN_TRABAJO } = useRegistros();
  const sesion = useAuth();
  const actaVisible = !esSoloDocente(sesion.rolesSesion.filter(sesion.rolActivo)) || actaDisponibleParaDocente(PLAN_TRABAJO, sesion.cuentaActiva?.usuario);
  const { vistaActual, setVistaActual } = useUI();
  if (esAdministradorTI(rolesSesion.filter(rolActivo))) return null;
  if (esEstudiante(rolesSesion)) return <NavegacionInferior items={SECCIONES_ESTUDIANTE} activo={vistaActual} onElegir={setVistaActual} />;
  const items = SECCIONES_MOVIL.filter((s) => s.siempre || (puede(moduloDeVista(s.id)) && (s.id !== 'evaluaciones' || actaVisible)));
  return <NavegacionInferior items={items} activo={vistaActual} onElegir={setVistaActual} />;
}
