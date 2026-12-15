import { useRegistros } from '../../context/RegistrosContext.jsx';
import { DIAS_SEMANA, hoyLocal } from '../../utils/fechas.js';
import { useAhora } from '../../hooks/useAhora.js';
import { COLORES_DIA } from '../../utils/horarioEscolar.js';
import { avisoEspacio } from '../../utils/movil.js';
import '../../styles/widgets/EspacioEstudiante.css';

export default function ClasesEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO, MATERIAS } = useRegistros();
  const ahora = useAhora();
  const aviso = avisoEspacio(MI_ESPACIO, CARGA_MI_ESPACIO);
  if (aviso) return <p className="widget-espacio-estudiante-aviso">{aviso}</p>;
  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;
  const bloques = MI_ESPACIO.clases.flatMap((c) => c.horario.map((h) => ({ ...h, materia: nombreMateria(c.materia), docente: c.docente })));
  const sinHorario = MI_ESPACIO.clases.filter((c) => c.horario.length === 0);
  const hoy = ahora.getDay();
  const hora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  const hayClases = MI_ESPACIO.ciclo.estado === 'en-curso' && !(MI_ESPACIO.ciclo.asuetos ?? []).includes(hoyLocal());
  const enCurso = (b) => hayClases && b.dia === hoy && hora >= b.inicio && hora < b.fin;
  const dias = [...new Set(bloques.map((b) => b.dia))].sort((a, b) => ((a - hoy + 7) % 7) - ((b - hoy + 7) % 7));

  return (
    <div className="widget-espacio-estudiante">
      {dias.map((dia) => (
        <section key={dia} className="widget-espacio-estudiante-seccion">
          <span className="widget-espacio-estudiante-dia" style={{ background: COLORES_DIA[dia]?.fondo ?? '#e5e7eb' }}>
            {dia === hoy ? `Hoy · ${DIAS_SEMANA[dia]}` : DIAS_SEMANA[dia]}
          </span>
          {bloques.filter((b) => b.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio)).map((b, i) => (
            <div key={i} className={'widget-espacio-estudiante-tarjeta' + (enCurso(b) ? ' widget-espacio-estudiante-en-curso' : '')} style={{ borderLeftColor: COLORES_DIA[dia]?.acento ?? '#9ca3af' }}>
              <span className="widget-espacio-estudiante-hora">
                {`${b.inicio}–${b.fin}`}
                {enCurso(b) && <span className="widget-espacio-estudiante-en-curso-etiqueta">En curso</span>}
              </span>
              <span className="widget-espacio-estudiante-titulo">{b.materia}</span>
              {b.docente && <span className="widget-espacio-estudiante-detalle">{b.docente}</span>}
            </div>
          ))}
        </section>
      ))}
      {sinHorario.length > 0 && (
        <section className="widget-espacio-estudiante-seccion">
          <span className="widget-espacio-estudiante-dia">Sin horario fijo</span>
          {sinHorario.map((c) => (
            <div key={c.materia} className="widget-espacio-estudiante-tarjeta">
              <span className="widget-espacio-estudiante-titulo">{nombreMateria(c.materia)}</span>
              {c.docente && <span className="widget-espacio-estudiante-detalle">{c.docente}</span>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
