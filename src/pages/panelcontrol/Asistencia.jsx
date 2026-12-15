import { useState } from 'react';
import BotonS from '../../components/base/BotonS.jsx';
import Modal from '../../components/base/Modal.jsx';
import Interruptor from '../../components/base/Interruptor.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import '../../styles/pages/panelcontrol/Asistencia.css';

export default function Asistencia() {
  const { REGLAS_ASISTENCIA, cambiarProtocoloAsistencia } = useRegistros();
  const { setPanelControlActivo } = useUI();
  const [porCambiar, setPorCambiar] = useState(null);
  const [error, setError] = useState('');
  const activo = REGLAS_ASISTENCIA?.protocoloIngreso !== false;

  async function confirmar() {
    setError('');
    try {
      await cambiarProtocoloAsistencia(porCambiar);
      setPorCambiar(null);
    } catch (e) {
      setError(e?.mensaje ?? 'No se pudo cambiar.');
    }
  }

  return (
    <div className="panelcontrol-asistencia">
      <div className="panelcontrol-asistencia-volver">
        <BotonS onClick={() => setPanelControlActivo(null)}>Volver</BotonS>
      </div>
      <section className="panelcontrol-asistencia-seccion">
        <h3><i className="ri-door-open-line" /> Protocolo de ingreso y salida</h3>
        <div className="panelcontrol-asistencia-fila">
          <span>{activo ? 'Activo: el alumno registra su ingreso al plantel antes de pasar lista en sus clases.' : 'Inactivo: solo se pasa lista por clase.'}</span>
          <Interruptor encendido={activo} onCambiar={() => setPorCambiar(!activo)} ariaLabel="Protocolo de ingreso y salida" textoEncendido="Activo" textoApagado="Inactivo" />
        </div>
        <p className="panelcontrol-asistencia-nota">Solo el Administrador TI lo activa o desactiva.</p>
      </section>
      <Modal
        abierto={porCambiar !== null}
        titulo={porCambiar ? '¿Activar el protocolo de ingreso?' : '¿Desactivar el protocolo de ingreso?'}
        onCerrar={() => { setPorCambiar(null); setError(''); }}
        acciones={<><BotonS variant="claro" onClick={() => { setPorCambiar(null); setError(''); }}>Cancelar</BotonS><BotonS onClick={confirmar}>{porCambiar ? 'Activar' : 'Desactivar'}</BotonS></>}
      >
        <p>{porCambiar
          ? 'Desde ahora los alumnos deberán registrar su ingreso al plantel; sin él, no se les pasa lista ni se les registran puntajes del día.'
          : 'Los alumnos ya no registrarán su ingreso: solo se pasará lista por clase.'}</p>
        {error && <p className="panelcontrol-asistencia-error">{error}</p>}
      </Modal>
    </div>
  );
}
