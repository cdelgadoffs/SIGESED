import MarcoMovil from '../../components/base/MarcoMovil.jsx';
import NavegacionMovil from '../../components/widgets/NavegacionMovil.jsx';
import MenuMovil from '../../components/widgets/MenuMovil.jsx';
import ClasesEstudiante from '../../components/widgets/ClasesEstudiante.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';

export default function MisClases() {
  const { MI_ESPACIO } = useRegistros();
  return (
    <MarcoMovil
      titulo="Clases"
      subtitulo={MI_ESPACIO?.ciclo ? `Ciclo escolar ${MI_ESPACIO.ciclo.id}` : ''}
      accion={<MenuMovil />}
      navegacion={<NavegacionMovil />}
    >
      <ClasesEstudiante />
    </MarcoMovil>
  );
}
