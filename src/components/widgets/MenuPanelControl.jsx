import BotonSeleccionablePanel from '../base/BotonSeleccionablePanel.jsx';
import DatosPlantel from '../../pages/panelcontrol/DatosPlantel.jsx';
import CalendarizacionAnual from '../../pages/panelcontrol/CalendarizacionAnual.jsx';
import Asistencia from '../../pages/panelcontrol/Asistencia.jsx';
import Respaldos from '../../pages/panelcontrol/Respaldos.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';

const ITEMS_PANEL_CONTROL = [
  { id: 'plantel', label: 'Datos del plantel', Panel: DatosPlantel, modulo: 'panelControl', nivel: 'editar' },
  { id: 'calendarizacion', label: 'Calendarización anual', Panel: CalendarizacionAnual, roles: ['administrador-ti', 'coordinador-educativo'] },
  { id: 'asistencia', label: 'Asistencia', Panel: Asistencia, roles: ['administrador-ti'] },
  { id: 'respaldos', label: 'Respaldos', Panel: Respaldos, roles: ['administrador-ti'] },
];

export default function MenuPanelControl() {
  const { panelControlActivo, setPanelControlActivo } = useUI();
  const { rolesSesion, rolActivo, puede } = useAuth();
  const vigentes = rolesSesion.filter(rolActivo);
  const items = ITEMS_PANEL_CONTROL.filter((i) => (!i.roles || i.roles.some((r) => vigentes.includes(r))) && (!i.modulo || puede(i.modulo, i.nivel)));
  const activo = items.find((i) => i.id === panelControlActivo);

  if (activo) {
    const Panel = activo.Panel;
    return <Panel />;
  }

  return (
    <>
      {items.map((item) => (
        <BotonSeleccionablePanel key={item.id} onClick={() => setPanelControlActivo(item.id)}>
          {item.label}
        </BotonSeleccionablePanel>
      ))}
    </>
  );
}
