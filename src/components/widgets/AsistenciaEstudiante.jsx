import { useRegistros } from '../../context/RegistrosContext.jsx';
import { avisoEspacio } from '../../utils/movil.js';
import '../../styles/widgets/EspacioEstudiante.css';

export default function AsistenciaEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO } = useRegistros();
  const aviso = avisoEspacio(MI_ESPACIO, CARGA_MI_ESPACIO);
  return <p className="widget-espacio-estudiante-aviso">{aviso ?? 'Tu asistencia por clase aparecerá aquí cuando el registro de asistencia esté disponible.'}</p>;
}
