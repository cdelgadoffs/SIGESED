import MarcoMovil from '../../components/base/MarcoMovil.jsx';
import NavegacionMovil from '../../components/widgets/NavegacionMovil.jsx';
import MenuMovil from '../../components/widgets/MenuMovil.jsx';
import CalificacionesEstudiante from '../../components/widgets/CalificacionesEstudiante.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';

export default function MisCalificaciones() {
  const { MI_ESPACIO } = useRegistros();
  return (
    <MarcoMovil
      titulo="Boletas"
      subtitulo={MI_ESPACIO?.estudiante?.nombre ?? ''}
      accion={<MenuMovil />}
      navegacion={<NavegacionMovil />}
    >
      <CalificacionesEstudiante />
    </MarcoMovil>
  );
}
