import Topbar from '../components/widgets/Topbar.jsx';
import CintaCiclos from '../components/widgets/CintaCiclos.jsx';
import Sidebar1 from '../components/base/Sidebar1.jsx';
import Sidebar2 from '../components/base/Sidebar2.jsx';
import Sidebar3 from '../components/base/Sidebar3.jsx';
import Sidebar5 from '../components/base/Sidebar5.jsx';
import PanelPrincipal from '../components/base/PanelPrincipal.jsx';
import MenuPrincipal from '../components/widgets/MenuPrincipal.jsx';
import MenuPanelControl from '../components/widgets/MenuPanelControl.jsx';
import RolesSesion from '../components/widgets/RolesSesion.jsx';
import ListaPlanTrabajo from '../components/widgets/ListaPlanTrabajo.jsx';
import CriteriosDocente from '../components/widgets/CriteriosDocente.jsx';
import ClasePlanTrabajo from '../components/widgets/ClasePlanTrabajo.jsx';
import BitacoraCalificaciones from '../components/widgets/BitacoraCalificaciones.jsx';
import FormularioCriterios from '../components/widgets/FormularioCriterios.jsx';
import CapturaEntregas from '../components/widgets/CapturaEntregas.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useRegistros } from '../context/RegistrosContext.jsx';
import { useUI, ANCHO_SIDEBAR1, ANCHO_SIDEBAR2, ANCHO_SIDEBAR3, ALTO_TOPBAR, ALTO_CINTA } from '../context/UIContext.jsx';
import { SELECCION_BITACORA, SELECCION_CRITERIOS } from '../utils/planTrabajo.js';

export default function PlanTrabajo() {
  const { izquierdaSidebar1, sidebar5Abierto, cerrarSidebar5, sidebar5Ancho, registroSeleccionadoId, edicionPlanTrabajo, setEdicionPlanTrabajo } = useUI();
  const { PLANTEL, PLAN_TRABAJO, cicloActivoId } = useRegistros();
  const izquierdaSidebar2 = izquierdaSidebar1 + ANCHO_SIDEBAR1;
  const izquierdaSidebar3 = izquierdaSidebar2 + ANCHO_SIDEBAR2;
  const arriba = ALTO_TOPBAR + ALTO_CINTA;
  const { puede } = useAuth();
  const coordina = puede('planTrabajo', 'editar');
  const vistaCriterios = coordina && registroSeleccionadoId === SELECCION_CRITERIOS;
  const enCriterios = vistaCriterios && edicionPlanTrabajo?.tipo === 'criterios';
  const enCaptura = edicionPlanTrabajo?.tipo === 'captura';
  const edicionAbierta = enCriterios || enCaptura;

  let contenido = <p style={{ margin: 0, fontSize: 13.5, color: '#888' }}>Elige una materia de la lista para registrar o consultar su avance.</p>;
  if (vistaCriterios) contenido = <CriteriosDocente />;
  else if (registroSeleccionadoId === SELECCION_BITACORA && PLAN_TRABAJO.bitacora) contenido = <BitacoraCalificaciones />;
  else if (registroSeleccionadoId && registroSeleccionadoId !== SELECCION_CRITERIOS && registroSeleccionadoId !== SELECCION_BITACORA) contenido = <ClasePlanTrabajo />;

  return (
    <>
      <Topbar />
      <CintaCiclos />
      <Sidebar1 izquierda={izquierdaSidebar1} arriba={arriba} titulo={PLANTEL?.nombre ?? 'SIGESED'} subtitulo={PLANTEL?.institucion || 'Sistema Integral de Gestión Educativa'}>
        <MenuPrincipal />
      </Sidebar1>
      <Sidebar2
        izquierda={izquierdaSidebar2}
        arriba={arriba}
        mostrarCerrar={false}
        badge="Plan de trabajo"
        subtitulo={cicloActivoId ? `Ciclo escolar ${cicloActivoId}` : 'Sin ciclo escolar'}
      >
        <ListaPlanTrabajo />
      </Sidebar2>
      <Sidebar3
        abierto={edicionAbierta}
        izquierda={izquierdaSidebar3}
        arriba={arriba}
        badge={enCriterios ? 'Criterios de evaluación' : 'Registro de entregas'}
        onCerrar={() => setEdicionPlanTrabajo(null)}
      >
        {enCriterios ? <FormularioCriterios /> : <CapturaEntregas />}
      </Sidebar3>
      <Sidebar5 debajoTitulo={<RolesSesion />} abierto={sidebar5Abierto} ancho={sidebar5Ancho} arriba={ALTO_TOPBAR} onCerrar={cerrarSidebar5}>
        <MenuPanelControl />
      </Sidebar5>
      <PanelPrincipal izquierda={izquierdaSidebar3 + (edicionAbierta ? ANCHO_SIDEBAR3 : 0)} arriba={arriba}>
        {contenido}
      </PanelPrincipal>
    </>
  );
}
