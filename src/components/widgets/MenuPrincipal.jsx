import BotonSeleccionableMenu from '../base/BotonSeleccionableMenu.jsx';
import SubMenuDD from './SubMenuDD.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { moduloDeVista } from '../../utils/permisos.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import '../../styles/widgets/MenuPrincipal.css';
import { actaDisponibleParaDocente } from '../../utils/planTrabajo.js';
import { esSoloDocente } from '../../utils/permisos.js';

const ITEMS_MENU_PRINCIPAL = [
  { id: 'inicio', label: 'Inicio', icono: 'ri-home-4-line', destacado: true },
  { id: 'asistencia', label: 'Asistencia general', icono: 'ri-calendar-check-line' },
  { id: 'bitacora', label: 'Bitácora estudiantil', icono: 'ri-draft-line' },
  { id: 'horarios', label: 'Control de horarios', icono: 'ri-time-line' },
  { id: 'cursos', label: 'Cursos extracurriculares', icono: 'ri-award-line' },
  { id: 'kardex', label: 'Kárdex académico', icono: 'ri-file-user-line' },
  {
    id: 'registros',
    label: 'Matrícula',
    icono: 'ri-team-line',
    hijos: [
      { id: 'grupos', nombre: 'Grupos', lista: 'GRUPOS' },
      { id: 'personal', nombre: 'Personal administrativo', lista: 'PERSONAL' },
      { id: 'estudiantes', nombre: 'Estudiantes', lista: 'ESTUDIANTES' },
    ],
  },
  { id: 'planEstudios', label: 'Plan de estudios', icono: 'ri-book-open-line' },
  {
    id: 'planTrabajo',
    label: 'Plan de trabajo',
    icono: 'ri-task-line',
    nivelSecciones: 'editar',
    secciones: [
      { id: 'criterios', nombre: 'Criterios de evaluación' },
      { id: 'bitacora', nombre: 'Bitácora de calificaciones', agregar: false },
    ],
  },
  { id: 'evaluaciones', label: 'Registro de evaluaciones', icono: 'ri-file-edit-line' },
];

export default function MenuPrincipal() {
  const registros = useRegistros();
  const { puede, puedeAccion } = useAuth();
  const sesion = useAuth();
  const actaVisible = !esSoloDocente(sesion.rolesSesion.filter(sesion.rolActivo)) || actaDisponibleParaDocente(registros.PLAN_TRABAJO, sesion.cuentaActiva?.usuario);
  const { setEdicionPlanTrabajo, vistaActual, setVistaActual, abrirNuevoRegistro, registrosAbierto, setRegistrosAbierto, planTrabajoAbierto, setPlanTrabajoAbierto, registroSeleccionadoId, setRegistroSeleccionadoId } = useUI();

  function irA(vista) {
    setVistaActual(vista);
    setRegistrosAbierto(false);
    setPlanTrabajoAbierto(false);
  }

  function irASeccion(item, seccion) {
    if (vistaActual !== item.id) setVistaActual(item.id);
    setRegistroSeleccionadoId(seccion);
  }

  function agregarEnSeccion(item, seccion) {
    irASeccion(item, seccion);
    setEdicionPlanTrabajo({ tipo: 'criterios', alcance: 'global' });
  }

  function alternarSecciones(item, activo) {
    setRegistrosAbierto(false);
    if (!activo) {
      irASeccion(item, item.secciones[0].id);
      setPlanTrabajoAbierto(true);
      return;
    }
    setPlanTrabajoAbierto((a) => !a);
  }

  function alternarGrupo(item, activo) {
    setPlanTrabajoAbierto(false);
    if (!activo) {
      setVistaActual(item.hijos[0].id);
      setRegistrosAbierto(true);
      return;
    }
    setRegistrosAbierto((a) => !a);
  }

  function agregar(vista) {
    setVistaActual(vista);
    abrirNuevoRegistro();
  }

  return (
    <div className="widget-menu-principal">
      {ITEMS_MENU_PRINCIPAL.filter((item) => puede(item.hijos ? moduloDeVista(item.hijos[0].id) : item.id) && (item.id !== 'evaluaciones' || actaVisible)).map((item) => {
        if (item.secciones && puede(item.id, item.nivelSecciones)) {
          const activo = vistaActual === item.id;
          return (
            <div key={item.id} className="widget-menu-principal-secciones">
              <BotonSeleccionableMenu icono={item.icono} activo={activo} expandible expandido={planTrabajoAbierto} onClick={() => alternarSecciones(item, activo)}>
                {item.label}
              </BotonSeleccionableMenu>
              {planTrabajoAbierto && (
                <SubMenuDD
                  items={item.secciones}
                  activoId={activo ? registroSeleccionadoId : null}
                  onSeleccionar={(id) => irASeccion(item, id)}
                  onAgregar={(id) => agregarEnSeccion(item, id)}
                  iconoAgregar="+"
                />
              )}
            </div>
          );
        }
        if (!item.hijos) {
          return (
            <div key={item.id} className={item.destacado ? 'widget-menu-principal-destacado' : undefined}>
              <BotonSeleccionableMenu icono={item.icono} activo={vistaActual === item.id} onClick={() => irA(item.id)}>
                {item.label}
              </BotonSeleccionableMenu>
            </div>
          );
        }
        const activo = item.hijos.some((h) => h.id === vistaActual);
        return (
          <div key={item.id}>
            <BotonSeleccionableMenu
              icono={item.icono}
              activo={activo}
              expandible
              expandido={registrosAbierto}
              onClick={() => alternarGrupo(item, activo)}
            >
              {item.label}
            </BotonSeleccionableMenu>
            {registrosAbierto && (
              <SubMenuDD
                items={item.hijos.map((h) => ({ id: h.id, nombre: h.nombre, badge: registros[h.lista].length, agregar: puedeAccion('matricula', `${h.id}.crear`) }))}
                activoId={vistaActual}
                onSeleccionar={setVistaActual}
                onAgregar={agregar}
                iconoAgregar="+"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
