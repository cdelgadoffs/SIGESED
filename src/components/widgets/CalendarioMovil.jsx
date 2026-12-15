import { useEffect } from 'react';
import { Semana, Vacaciones } from './CalendarioSemanal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useScrollbarPersonalizada } from '../../hooks/useScrollbarPersonalizada.js';
import { esEstudiante } from '../../utils/permisos.js';
import { fechaDiaMes, hoyLocal } from '../../utils/fechas.js';
import '../../styles/widgets/CalendarioSemanal.css';
import '../../styles/widgets/CalendarioMovil.css';

export default function CalendarioMovil() {
  const { rolesSesion } = useAuth();
  const { CICLOS, cicloActivoId, MI_ESPACIO } = useRegistros();
  const { contenedorRef, thumb, onScroll, onArrastrarThumb } = useScrollbarPersonalizada();
  const ciclo = esEstudiante(rolesSesion) ? MI_ESPACIO?.ciclo ?? null : CICLOS.find((c) => c.id === cicloActivoId);
  const hoy = hoyLocal();
  const filas = [
    ...(ciclo?.semanas ?? []).map((s) => ({ tipo: 'semana', inicio: s.inicio, dato: s })),
    ...(ciclo?.periodosVacacionales ?? []).map((v) => ({ tipo: 'vacaciones', inicio: v.inicio, dato: v })),
  ].sort((a, b) => a.inicio.localeCompare(b.inicio));

  useEffect(() => {
    const caja = contenedorRef.current;
    const actual = caja?.querySelector('.widget-calendario-semanal-actual');
    if (caja && actual) caja.scrollTop += actual.getBoundingClientRect().top - caja.getBoundingClientRect().top - 8;
  }, [contenedorRef, ciclo?.id, filas.length]);

  if (!ciclo || filas.length === 0) return null;

  return (
    <section className="widget-calendario-movil">
      <div className="widget-calendario-movil-encabezado">
        <span>Calendario del ciclo</span>
        {ciclo.fechaInicio && <small>{`${fechaDiaMes(ciclo.fechaInicio)} – ${fechaDiaMes(ciclo.fechaFin)}`}</small>}
      </div>
      <div className="widget-calendario-movil-wrap">
        <div className="widget-calendario-movil-lista" ref={contenedorRef} onScroll={onScroll}>
          {filas.map((f) => (f.tipo === 'semana'
            ? <Semana key={f.inicio} semana={f.dato} asuetos={ciclo.asuetos ?? []} hoy={hoy} />
            : <Vacaciones key={f.inicio} periodo={f.dato} hoy={hoy} />))}
        </div>
        {thumb.visible && (
          <div className="widget-calendario-movil-thumb" style={{ height: thumb.alto, top: thumb.top }} onMouseDown={onArrastrarThumb} />
        )}
      </div>
    </section>
  );
}
