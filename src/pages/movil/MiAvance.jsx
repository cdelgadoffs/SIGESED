import MarcoMovil from '../../components/base/MarcoMovil.jsx';
import NavegacionMovil from '../../components/widgets/NavegacionMovil.jsx';
import MenuMovil from '../../components/widgets/MenuMovil.jsx';
import AvanceEstudiante from '../../components/widgets/AvanceEstudiante.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';

export default function MiAvance() {
  const { MI_ESPACIO } = useRegistros();
  return (
    <MarcoMovil
      titulo="Avance"
      subtitulo={MI_ESPACIO?.ciclo ? `Ciclo escolar ${MI_ESPACIO.ciclo.id}` : ''}
      accion={<MenuMovil />}
      navegacion={<NavegacionMovil />}
    >
      <AvanceEstudiante />
    </MarcoMovil>
  );
}
