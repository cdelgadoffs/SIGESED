import { useState } from 'react';
import BotonS from '../base/BotonS.jsx';
import Modal from '../base/Modal.jsx';
import Textarea from '../base/Textarea.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { filtrarEstudiantes, nombreCompleto, ordenarPorTexto } from '../../utils/registros.js';
import { fechaLarga, hoyLocal } from '../../utils/fechas.js';
import { esAdministradorTI, ROL_COORDINADOR } from '../../utils/permisos.js';
import '../../styles/widgets/IngresosDelDia.css';

export default function IngresosDelDia() {
  const { PLAN_TRABAJO, ESTUDIANTES, GRUPOS, CARGA_PLAN, registrarIngresoManual } = useRegistros();
  const { rolesSesion, rolActivo } = useAuth();
  const { terminoBusqueda } = useUI();
  const [elegido, setElegido] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const coordina = esAdministradorTI(rolesSesion) || rolesSesion.filter(rolActivo).includes(ROL_COORDINADOR);
  const hoy = hoyLocal();

  if (!PLAN_TRABAJO.cicloId) return <p className="widget-ingresos-dia-mensaje">{CARGA_PLAN.cargando ? 'Cargando…' : 'No hay un ciclo escolar activo.'}</p>;
  if (!PLAN_TRABAJO.protocoloIngreso) return <p className="widget-ingresos-dia-mensaje">El protocolo de ingreso al plantel está desactivado: solo se pasa lista por clase.</p>;

  const inscritos = new Set(PLAN_TRABAJO.clases.flatMap((c) => c.alumnos));
  const alumnos = ordenarPorTexto(filtrarEstudiantes(ESTUDIANTES.filter((e) => e.activo !== false && inscritos.has(e.id)), GRUPOS, terminoBusqueda), nombreCompleto);
  const ingresos = new Map((PLAN_TRABAJO.asistencia ?? []).filter((f) => f.tipo === 'ingreso' && f.fecha === hoy).map((f) => [f.estudianteId, f]));
  const conIngreso = alumnos.filter((e) => ingresos.has(e.id)).length;

  async function guardar() {
    setError('');
    try {
      await registrarIngresoManual(elegido.id, motivo);
      setElegido(null);
      setMotivo('');
    } catch (e) {
      setError(e?.mensaje ?? 'No se pudo registrar.');
    }
  }

  return (
    <div className="widget-ingresos-dia">
      <div className="widget-ingresos-dia-cabecera">
        <h2>Ingresos al plantel</h2>
        <span>{`${fechaLarga(hoy)} · ${conIngreso} de ${alumnos.length} con ingreso`}</span>
      </div>
      <ul className="widget-ingresos-dia-lista">
        {alumnos.map((e) => {
          const ingreso = ingresos.get(e.id);
          const grupo = GRUPOS.find((g) => g.id === e.grupo)?.nombre ?? '';
          return (
            <li key={e.id} className="widget-ingresos-dia-fila">
              <span className={`widget-ingresos-dia-punto${ingreso ? (ingreso.estatus === 'retardo' ? ' widget-ingresos-dia-retardo' : ' widget-ingresos-dia-ok') : ''}`} />
              <span className="widget-ingresos-dia-nombre">{nombreCompleto(e)}<small>{grupo}</small></span>
              <span className="widget-ingresos-dia-estado">
                {ingreso ? `${ingreso.estatus === 'retardo' ? 'Con retardo' : 'A tiempo'}${ingreso.manual ? ' · manual' : ''}${ingreso.confirmacion === 'confirmada' ? ' · confirmado' : ''}` : 'Sin ingreso'}
              </span>
              {coordina && !ingreso && <BotonS variant="claro" onClick={() => { setElegido(e); setMotivo(''); setError(''); }}>Registrar a mano</BotonS>}
            </li>
          );
        })}
      </ul>
      <Modal
        abierto={!!elegido}
        titulo={elegido ? `Ingreso manual de ${nombreCompleto(elegido)}` : ''}
        onCerrar={() => setElegido(null)}
        acciones={<><BotonS variant="claro" onClick={() => setElegido(null)}>Cancelar</BotonS><BotonS onClick={guardar} disabled={!motivo.trim()}>Registrar</BotonS></>}
      >
        <p>Escribe el motivo (por ejemplo, olvidó registrarse o se quedó sin batería).</p>
        <Textarea value={motivo} onChange={setMotivo} placeholder="Motivo" enfocar={!!elegido} />
        {error && <p className="widget-ingresos-dia-error">{error}</p>}
      </Modal>
    </div>
  );
}
