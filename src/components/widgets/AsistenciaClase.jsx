import { useState } from 'react';
import BotonS from '../base/BotonS.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { nombreCompleto } from '../../utils/registros.js';
import { hoyLocal } from '../../utils/fechas.js';
import { TEXTO_SESION } from '../../utils/asistencia.js';
import '../../styles/widgets/AsistenciaClase.css';

export default function AsistenciaClase({ clase, alumnos, puedeConfirmar }) {
  const { PLAN_TRABAJO, confirmarAsistencias } = useRegistros();
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const hoy = hoyLocal();
  const deHoy = (PLAN_TRABAJO.asistencia ?? []).filter((f) => f.fecha === hoy);
  const solicitud = (id) => deHoy.find((f) => f.tipo === 'clase' && f.grupoId === clase.grupoId && f.materia === clase.materia && f.estudianteId === id);
  const ingreso = (id) => deHoy.find((f) => f.tipo === 'ingreso' && f.estudianteId === id);
  const pendientes = alumnos.filter((e) => solicitud(e.id)?.confirmacion === 'pendiente');

  async function decidir(decisiones) {
    setError('');
    setEnviando(true);
    try {
      await confirmarAsistencias({ grupoId: clase.grupoId, materia: clase.materia, docenteId: clase.docenteId, fecha: hoy, decisiones });
    } catch (e) {
      setError(e?.mensaje ?? 'No se pudo guardar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="widget-asistencia-clase">
      <div className="widget-asistencia-clase-cabecera">
        <p className="widget-asistencia-clase-titulo">Asistencia de hoy</p>
        {puedeConfirmar && pendientes.length > 0 && (
          <BotonS variant="claro" disabled={enviando} onClick={() => decidir(pendientes.map((e) => ({ estudianteId: e.id, confirmar: true })))}>
            {`Confirmar todas (${pendientes.length})`}
          </BotonS>
        )}
      </div>
      {error && <p className="widget-asistencia-clase-error">{error}</p>}
      <ul className="widget-asistencia-clase-lista">
        {alumnos.map((e) => {
          const s = solicitud(e.id);
          const i = ingreso(e.id);
          const estado = !s ? 'sin' : s.confirmacion === 'confirmada' ? s.estatus : s.confirmacion;
          return (
            <li key={e.id} className="widget-asistencia-clase-fila">
              <span className={`widget-asistencia-clase-punto widget-asistencia-clase-${estado}`} />
              <span className="widget-asistencia-clase-nombre">{nombreCompleto(e)}</span>
              <span className="widget-asistencia-clase-detalle">
                {s ? `${s.estatus === 'retardo' ? 'Retardo' : 'A tiempo'} · ${TEXTO_SESION[estado] ?? (s.confirmacion === 'confirmada' ? 'Confirmada' : s.confirmacion)}` : (PLAN_TRABAJO.protocoloIngreso && !i ? 'Sin ingreso al plantel' : 'Sin solicitud')}
              </span>
              {puedeConfirmar && s?.confirmacion === 'pendiente' && (
                <span className="widget-asistencia-clase-acciones">
                  <button type="button" disabled={enviando} title="Confirmar" onClick={() => decidir([{ estudianteId: e.id, confirmar: true }])}><i className="ri-check-line" /></button>
                  <button type="button" disabled={enviando} title="Denegar" onClick={() => decidir([{ estudianteId: e.id, confirmar: false }])}><i className="ri-close-line" /></button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
