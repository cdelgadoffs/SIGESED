import BotonSeleccionableMenu from '../base/BotonSeleccionableMenu.jsx';
import BotonAgregar from '../base/BotonAgregar.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useScrollbarPersonalizada } from '../../hooks/useScrollbarPersonalizada.js';
import { filtrarEstudiantes, nombreCompleto, ordenarPorTexto, registroActivo, segunEstado } from '../../utils/registros.js';
import { estudiantesDelDocente } from '../../utils/inscripciones.js';
import { evaluacionDe } from '../../utils/evaluaciones.js';
import '../../styles/widgets/ListaEstudiantesSidebar.css';

export default function ListaEstudiantesSidebar({ onAgregar, soloDelDocente = false, separarActas = false, soloTerminadas = false }) {
  const { ESTUDIANTES, GRUPOS, INSCRIPCIONES, EVALUACIONES, cicloActivoId, CARGA } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, setRegistroSeleccionadoId, filtroEstado, sidebar3Abierto } = useUI();
  const { contenedorRef, thumb, onScroll, onArrastrarThumb } = useScrollbarPersonalizada();
  const { cargando, error } = CARGA.estudiantes;
  const { cuentaActiva } = useAuth();
  const disponibles = soloDelDocente ? estudiantesDelDocente(ESTUDIANTES, INSCRIPCIONES, cicloActivoId, cuentaActiva?.usuario) : ESTUDIANTES;
  const visibles = ordenarPorTexto(segunEstado(filtrarEstudiantes(disponibles, GRUPOS, terminoBusqueda), filtroEstado), nombreCompleto);
  const activo = registroActivo(visibles, registroSeleccionadoId);
  const conActa = (e) => !!cicloActivoId && !!evaluacionDe(EVALUACIONES, e.id, cicloActivoId);
  const grupos = soloTerminadas
    ? [{ id: 'terminadas', titulo: 'Boleta guardada', icono: 'ri-checkbox-circle-line', lista: visibles.filter(conActa) }]
    : separarActas && visibles.length > 0
    ? [
      { id: 'terminadas', titulo: 'Boleta guardada', icono: 'ri-checkbox-circle-line', lista: visibles.filter(conActa) },
      { id: 'pendientes', titulo: 'Sin boleta', icono: 'ri-time-line', lista: visibles.filter((e) => !conActa(e)) },
    ]
    : [{ id: 'todos', lista: visibles }];

  function fila(e) {
    return (
      <div key={e.id} className={e.genero === 'mujer' ? 'widget-lista-estudiantes-sidebar-mujer' : undefined}>
        <BotonSeleccionableMenu
          icono="ri-user-line"
          deshabilitado={sidebar3Abierto}
          activo={e.id === activo?.id}
          onClick={() => setRegistroSeleccionadoId(e.id)}
          accion={onAgregar && <BotonAgregar onClick={() => onAgregar(e.id)}>+</BotonAgregar>}
        >
          <span className="widget-lista-estudiantes-sidebar-nombre">{nombreCompleto(e)}</span>
        </BotonSeleccionableMenu>
      </div>
    );
  }

  let mensaje = null;
  if (ESTUDIANTES.length === 0) mensaje = cargando ? 'Cargando…' : (error ? `No se pudieron cargar los estudiantes: ${error.mensaje}` : 'Aún no hay estudiantes registrados.');
  else if (visibles.length === 0) {
    mensaje = terminoBusqueda.trim()
      ? `Sin coincidencias para «${terminoBusqueda}».`
      : `No hay estudiantes ${filtroEstado === 'inactivos' ? 'inactiv' : 'activ'}os.`;
  }

  return (
    <div className="widget-lista-estudiantes-sidebar-wrap">
      <div className="widget-lista-estudiantes-sidebar" ref={contenedorRef} onScroll={onScroll}>
        {mensaje && <p className="widget-lista-estudiantes-sidebar-mensaje">{mensaje}</p>}
        {grupos.map((g) => (
          <div key={g.id} className={g.titulo ? `widget-lista-estudiantes-sidebar-grupo widget-lista-estudiantes-sidebar-grupo-${g.id}` : undefined}>
            {g.titulo && (
              <div className="widget-lista-estudiantes-sidebar-titulo">
                <i className={g.icono} />
                <span>{g.titulo}</span>
                <span className="widget-lista-estudiantes-sidebar-conteo">{g.lista.length}</span>
              </div>
            )}
            {g.titulo && g.lista.length === 0 && <p className="widget-lista-estudiantes-sidebar-mensaje">Ninguno.</p>}
            {g.lista.map(fila)}
          </div>
        ))}
      </div>
      {thumb.visible && (
        <div
          className="widget-lista-estudiantes-sidebar-thumb"
          style={{ height: thumb.alto, top: thumb.top }}
          onMouseDown={onArrastrarThumb}
        />
      )}
    </div>
  );
}
