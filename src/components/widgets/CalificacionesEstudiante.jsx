import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { textoCuatrimestre } from '../../utils/registros.js';
import '../../styles/widgets/EspacioEstudiante.css';

function MarcaDeAgua({ texto }) {
  return (
    <div className="widget-espacio-estudiante-marca" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <span key={i}>{texto}</span>)}
    </div>
  );
}

export default function CalificacionesEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO, MATERIAS } = useRegistros();
  const { cuentaActiva } = useAuth();
  const [abierta, setAbierta] = useState(null);
  const [consulta] = useState(() => new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }));
  if (CARGA_MI_ESPACIO.error) return <p className="widget-espacio-estudiante-aviso">{`No se pudo cargar tu información: ${CARGA_MI_ESPACIO.error.mensaje}`}</p>;
  if (!MI_ESPACIO) return <p className="widget-espacio-estudiante-aviso">Cargando…</p>;
  const boletas = MI_ESPACIO.boletas ?? [];
  if (boletas.length === 0) {
    return (
      <div className="widget-espacio-estudiante">
        <div className="widget-espacio-estudiante-navegador">
          <button type="button" aria-label="Ciclo anterior" disabled><i className="ri-arrow-left-s-line" aria-hidden="true" /></button>
          <div className="widget-espacio-estudiante-navegador-ciclo">
            <strong>Sin boletas</strong>
            <span>0 de 0</span>
          </div>
          <button type="button" aria-label="Ciclo siguiente" disabled><i className="ri-arrow-right-s-line" aria-hidden="true" /></button>
        </div>
        <p className="widget-espacio-estudiante-aviso">Tus boletas aparecerán aquí cuando concluya cada ciclo escolar.</p>
      </div>
    );
  }

  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;
  const indice = Math.min(Math.max(0, boletas.findIndex((b) => b.cicloId === abierta)), boletas.length - 1);
  const b = boletas[indice];
  const marca = `${cuentaActiva?.nombre ?? MI_ESPACIO.estudiante.nombre} · ${MI_ESPACIO.estudiante.matricula ?? ''} · ${consulta}`;

  return (
    <div className="widget-espacio-estudiante">
      <div className="widget-espacio-estudiante-navegador">
        <button type="button" aria-label="Ciclo anterior" disabled={indice >= boletas.length - 1} onClick={() => setAbierta(boletas[indice + 1].cicloId)}>
          <i className="ri-arrow-left-s-line" aria-hidden="true" />
        </button>
        <div className="widget-espacio-estudiante-navegador-ciclo">
          <strong>{`Ciclo ${b.cicloId}`}</strong>
          <span>{`${boletas.length - indice} de ${boletas.length}`}</span>
        </div>
        <button type="button" aria-label="Ciclo siguiente" disabled={indice === 0} onClick={() => setAbierta(boletas[indice - 1].cicloId)}>
          <i className="ri-arrow-right-s-line" aria-hidden="true" />
        </button>
      </div>
      <div className="widget-espacio-estudiante-tarjeta widget-espacio-estudiante-boleta">
        <div className="widget-espacio-estudiante-boleta-cuerpo">
          <MarcaDeAgua texto={marca} />
          <span className="widget-espacio-estudiante-boleta-dato">{textoCuatrimestre(MI_ESPACIO.estudiante.cuatrimestre)}</span>
          {b.calificaciones.map((c) => {
            const reprobada = c.calificacion === null || c.calificacion < 7;
            return (
              <div key={c.materia} className="widget-espacio-estudiante-fila widget-espacio-estudiante-boleta-fila">
                <span>{nombreMateria(c.materia)}</span>
                <span className={'widget-espacio-estudiante-calificacion' + (reprobada ? ' widget-espacio-estudiante-reprobada' : '')}>{c.calificacion ?? 'NP'}</span>
              </div>
            );
          })}
          <div className="widget-espacio-estudiante-fila widget-espacio-estudiante-boleta-promedio">
            <span>Promedio general</span>
            <strong className={b.promedio < 7 ? 'widget-espacio-estudiante-reprobada' : undefined}>{b.promedio.toFixed(2)}</strong>
          </div>
          {b.observaciones && <p className="widget-espacio-estudiante-boleta-obs">{b.observaciones}</p>}
        </div>
      </div>
    </div>
  );
}
