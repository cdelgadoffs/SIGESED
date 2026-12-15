import GraficaAnillo from '../base/GraficaAnillo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { esEstudiante, esSoloDocente } from '../../utils/permisos.js';
import { NIVELES_RENDIMIENTO, formatoPuntos } from '../../utils/planTrabajo.js';
import { textoCuatrimestre } from '../../utils/registros.js';
import '../../styles/widgets/AnilloRendimiento.css';

export default function AnilloRendimiento({ tamano = 72 }) {
  const { rolesSesion, rolActivo } = useAuth();
  const { PLAN_TRABAJO, MI_ESPACIO } = useRegistros();
  const alumno = esEstudiante(rolesSesion);
  const datos = alumno ? MI_ESPACIO?.rendimiento : PLAN_TRABAJO.rendimiento;
  const nivel = datos ? NIVELES_RENDIMIENTO[datos.nivel] : null;
  const titulo = alumno ? 'Tu rendimiento' : esSoloDocente(rolesSesion.filter(rolActivo)) ? 'Rendimiento de tus grupos' : 'Rendimiento del plantel';

  return (
    <div className="widget-anillo-rendimiento">
      <GraficaAnillo valor={alumno ? (nivel ? 100 : 0) : datos?.porcentaje ?? 0} color={nivel?.color} tamano={tamano}>
        {alumno
          ? <i className={datos ? 'ri-medal-line' : 'ri-hourglass-line'} style={{ color: nivel?.color ?? '#9ca3af' }} aria-hidden="true" />
          : <strong className="widget-anillo-rendimiento-valor">{datos ? `${formatoPuntos(datos.porcentaje)}%` : '—'}</strong>}
      </GraficaAnillo>
      <div className="widget-anillo-rendimiento-textos">
        <span className="widget-anillo-rendimiento-titulo">{titulo}</span>
        {datos
          ? <strong style={{ color: nivel.color }}>{nivel.texto}</strong>
          : <span className="widget-anillo-rendimiento-detalle">Aún sin registros</span>}
        {datos && !alumno && <span className="widget-anillo-rendimiento-detalle">{`Acumulado de ${datos.alumnos} ${datos.alumnos === 1 ? 'alumno' : 'alumnos'}`}</span>}
      </div>
      {alumno && MI_ESPACIO?.estudiante && (
        <span className="widget-anillo-rendimiento-cuatrimestre">
          {textoCuatrimestre(MI_ESPACIO.estudiante.cuatrimestre)}
        </span>
      )}
    </div>
  );
}
