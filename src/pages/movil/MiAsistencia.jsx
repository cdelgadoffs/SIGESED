import MarcoMovil from '../../components/base/MarcoMovil.jsx';
import NavegacionMovil from '../../components/widgets/NavegacionMovil.jsx';
import MenuMovil from '../../components/widgets/MenuMovil.jsx';
import AsistenciaEstudiante from '../../components/widgets/AsistenciaEstudiante.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';

export default function MiAsistencia() {
  const { MI_ESPACIO } = useRegistros();
  return (
    <MarcoMovil
      titulo="Asistencia"
      subtitulo={MI_ESPACIO?.ciclo ? `Ciclo escolar ${MI_ESPACIO.ciclo.id}` : ''}
      accion={<MenuMovil />}
      navegacion={<NavegacionMovil />}
    >
      <AsistenciaEstudiante />
    </MarcoMovil>
  );
}
