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
  if (boletas.length === 0) return <p className="widget-espacio-estudiante-aviso">Tus boletas aparecerán aquí cuando concluya cada ciclo escolar.</p>;

  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;
  const anios = [...new Set(boletas.map((b) => b.anio))];
  const actual = abierta ?? boletas[0].cicloId;
  const marca = `${cuentaActiva?.nombre ?? MI_ESPACIO.estudiante.nombre} · ${MI_ESPACIO.estudiante.matricula ?? ''} · ${consulta}`;

  return (
    <div className="widget-espacio-estudiante">
      {anios.map((anio) => (
        <section key={anio} className="widget-espacio-estudiante-anio">
          <h3>{anio}</h3>
          {boletas.filter((b) => b.anio === anio).map((b) => {
            const abiertaEsta = actual === b.cicloId;
            return (
              <div key={b.cicloId} className="widget-espacio-estudiante-tarjeta widget-espacio-estudiante-boleta">
                <button type="button" className="widget-espacio-estudiante-boleta-cabeza" onClick={() => setAbierta(abiertaEsta ? '' : b.cicloId)}>
                  <i className={abiertaEsta ? 'ri-arrow-down-s-line' : 'ri-arrow-right-s-line'} aria-hidden="true" />
                  <span className="widget-espacio-estudiante-titulo">{`Ciclo ${b.cicloId}`}</span>
                  <span className={'widget-espacio-estudiante-calificacion' + (b.promedio < 7 ? ' widget-espacio-estudiante-reprobada' : '')}>{b.promedio.toFixed(2)}</span>
                </button>
                {abiertaEsta && (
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
                      <strong>{b.promedio.toFixed(2)}</strong>
                    </div>
                    {b.observaciones && <p className="widget-espacio-estudiante-boleta-obs">{b.observaciones}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
