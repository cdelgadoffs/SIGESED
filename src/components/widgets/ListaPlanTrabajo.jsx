import BotonSeleccionableMenu from '../base/BotonSeleccionableMenu.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useScrollbarPersonalizada } from '../../hooks/useScrollbarPersonalizada.js';
import { nombreCompleto } from '../../utils/registros.js';
import { coincideBusqueda } from '../../utils/texto.js';
import '../../styles/widgets/ListaPlanTrabajo.css';

export default function ListaPlanTrabajo() {
  const { PLAN_TRABAJO, CARGA_PLAN, GRUPOS, MATERIAS, PERSONAL } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, setRegistroSeleccionadoId, setEdicionPlanTrabajo } = useUI();
  const { contenedorRef, thumb, onScroll, onArrastrarThumb } = useScrollbarPersonalizada();

  const clases = PLAN_TRABAJO.clases.map((c) => ({
    ...c,
    grupo: GRUPOS.find((g) => g.id === c.grupoId)?.nombre ?? '',
    nombreMateria: MATERIAS.find((m) => m.id === c.materia)?.nombre ?? c.materia,
    docente: nombreCompleto(PERSONAL.find((p) => p.id === c.docenteId) ?? {}),
  }))
    .filter((c) => coincideBusqueda(terminoBusqueda, [c.grupo, c.nombreMateria, c.docente]))
    .sort((a, b) => a.docente.localeCompare(b.docente, 'es') || a.grupo.localeCompare(b.grupo, 'es') || a.nombreMateria.localeCompare(b.nombreMateria, 'es'));
  const docentes = [...new Set(clases.map((c) => c.docenteId))];
  const variosDocentes = docentes.length > 1;

  function elegir(id) {
    setRegistroSeleccionadoId(id);
    setEdicionPlanTrabajo(null);
  }

  let mensaje = null;
  if (CARGA_PLAN.error) mensaje = CARGA_PLAN.error.mensaje;
  else if (PLAN_TRABAJO.clases.length === 0) mensaje = CARGA_PLAN.cargando ? 'Cargando…' : 'No hay materias con docente en este ciclo.';
  else if (clases.length === 0) mensaje = `Sin coincidencias para «${terminoBusqueda}».`;

  return (
    <div className="widget-lista-plan-trabajo-wrap">
      <div className="widget-lista-plan-trabajo" ref={contenedorRef} onScroll={onScroll}>
        {mensaje && <p className="widget-lista-plan-trabajo-mensaje">{mensaje}</p>}
        {docentes.map((docenteId) => {
          const propias = clases.filter((c) => c.docenteId === docenteId);
          return (
            <div key={docenteId}>
              <p className="widget-lista-plan-trabajo-ciclo">{variosDocentes ? propias[0].docente : 'Materias'}</p>
              {propias.map((c) => (
                <BotonSeleccionableMenu key={c.id} icono="ri-book-2-line" activo={registroSeleccionadoId === c.id} onClick={() => elegir(c.id)}>
                  <span className="widget-lista-plan-trabajo-nombre">{c.nombreMateria}</span>
                  <span className="widget-lista-plan-trabajo-detalle">{`${c.grupo} · ${c.alumnos.length} alumnos`}</span>
                </BotonSeleccionableMenu>
              ))}
            </div>
          );
        })}
      </div>
      {thumb.visible && (
        <div className="widget-lista-plan-trabajo-thumb" style={{ height: thumb.alto, top: thumb.top }} onMouseDown={onArrastrarThumb} />
      )}
    </div>
  );
}
