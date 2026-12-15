import { useState } from 'react';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { avisoEspacio } from '../../utils/movil.js';
import '../../styles/widgets/EspacioEstudiante.css';

const ESTADOS = {
  entregada: { texto: 'Entregada', clase: 'entregada' },
  justificada: { texto: 'Justificada', clase: 'justificada' },
  'sin-entrega': { texto: 'Sin entrega', clase: 'sin-entrega' },
  pendiente: { texto: 'Pendiente', clase: 'pendiente' },
  st: { texto: 'Sin tarea: no cuenta', clase: 'st' },
};

function textoExamen(examen) {
  if (!examen) return 'Sin capturar';
  if (examen.reprogramado) return 'Reprogramado';
  if (!examen.presento) return 'No presentó';
  return `Calificación ${examen.calificacion.toFixed(2)}`;
}

export default function AvanceEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO, MATERIAS } = useRegistros();
  const [abiertas, setAbiertas] = useState({});
  const aviso = avisoEspacio(MI_ESPACIO, CARGA_MI_ESPACIO);
  if (aviso) return <p className="widget-espacio-estudiante-aviso">{aviso}</p>;
  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;

  return (
    <div className="widget-espacio-estudiante">
      <div className="widget-espacio-estudiante-leyenda">
        {['entregada', 'justificada', 'sin-entrega', 'pendiente', 'st'].map((e) => (
          <span key={e}><i className={`widget-espacio-estudiante-punto widget-espacio-estudiante-${ESTADOS[e].clase}`} />{ESTADOS[e].texto.split(':')[0]}</span>
        ))}
      </div>
      {MI_ESPACIO.clases.map((c) => {
        const abierta = abiertas[c.materia] ?? true;
        return (
          <section key={c.materia} className="widget-espacio-estudiante-materia">
            <button type="button" className="widget-espacio-estudiante-materia-cabecera" onClick={() => setAbiertas((a) => ({ ...a, [c.materia]: !abierta }))} aria-expanded={abierta}>
              <i className={abierta ? 'ri-arrow-down-s-line' : 'ri-arrow-right-s-line'} aria-hidden="true" />
              <span className="widget-espacio-estudiante-textos">
                <span className="widget-espacio-estudiante-titulo">{nombreMateria(c.materia)}</span>
                {c.docente && <span className="widget-espacio-estudiante-detalle">{c.docente}</span>}
              </span>
            </button>
            {abierta && (
              c.avance.length === 0 ? (
                <p className="widget-espacio-estudiante-vacio">Tu docente aún no tiene registros para esta materia.</p>
              ) : (
                <div className="widget-espacio-estudiante-criterios">
                  {c.avance.map((a) => (
                    <div key={a.criterio} className={'widget-espacio-estudiante-criterio' + (a.tipo === 'examen' ? ' widget-espacio-estudiante-examen' : '')}>
                      <span className="widget-espacio-estudiante-criterio-nombre">
                        {a.criterio}
                        {typeof a.porcentaje === 'number' && <em className="widget-espacio-estudiante-criterio-valor">{`${a.porcentaje} %`}</em>}
                      </span>
                      {a.tipo === 'examen' ? (
                        <span className="widget-espacio-estudiante-examen-texto">{textoExamen(a.examen)}</span>
                      ) : (
                        <div className="widget-espacio-estudiante-puntos">
                          {a.casillas.map((p) => (
                            <div key={p.numero} className="widget-espacio-estudiante-registro" title={`${a.criterio} ${p.numero}${p.semana ? ` · semana ${p.semana}` : ''} · ${ESTADOS[p.estado]?.texto ?? 'Pendiente'}`}>
                              <span className={`widget-espacio-estudiante-punto widget-espacio-estudiante-${ESTADOS[p.estado]?.clase ?? 'pendiente'}`}>{p.numero}</span>
                              {p.semana && <span className="widget-espacio-estudiante-registro-semana">{`S${p.semana}`}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </section>
        );
      })}
    </div>
  );
}
