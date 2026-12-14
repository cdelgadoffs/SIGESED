import { useRegistros } from '../../context/RegistrosContext.jsx';
import { avisoEspacio } from '../../utils/movil.js';
import '../../styles/widgets/EspacioEstudiante.css';

export default function CalificacionesEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO, MATERIAS } = useRegistros();
  const aviso = avisoEspacio(MI_ESPACIO, CARGA_MI_ESPACIO);
  if (aviso) return <p className="widget-espacio-estudiante-aviso">{aviso}</p>;
  if (!MI_ESPACIO.calificaciones) return <p className="widget-espacio-estudiante-aviso">{`Tus calificaciones del ciclo ${MI_ESPACIO.ciclo.id} aparecerán aquí cuando concluya el ciclo.`}</p>;
  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;

  return (
    <div className="widget-espacio-estudiante">
      {MI_ESPACIO.calificaciones.map((c) => {
        const reprobada = c.calificacion === null || c.calificacion < 7;
        return (
          <div key={c.materia} className="widget-espacio-estudiante-tarjeta widget-espacio-estudiante-fila">
            <span className="widget-espacio-estudiante-titulo">{nombreMateria(c.materia)}</span>
            <span className={'widget-espacio-estudiante-calificacion' + (reprobada ? ' widget-espacio-estudiante-reprobada' : '')}>{c.calificacion ?? 'NP'}</span>
          </div>
        );
      })}
    </div>
  );
}
