import MarcoMovil from '../../components/base/MarcoMovil.jsx';
import NavegacionMovil from '../../components/widgets/NavegacionMovil.jsx';
import MenuMovil from '../../components/widgets/MenuMovil.jsx';
import CalificacionesEstudiante from '../../components/widgets/CalificacionesEstudiante.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';

export default function MisCalificaciones() {
  const { MI_ESPACIO } = useRegistros();
  return (
    <MarcoMovil
      titulo="Calificaciones"
      subtitulo={MI_ESPACIO?.ciclo ? `Ciclo escolar ${MI_ESPACIO.ciclo.id}` : ''}
      accion={<MenuMovil />}
      navegacion={<NavegacionMovil />}
    >
      <CalificacionesEstudiante />
    </MarcoMovil>
  );
}
