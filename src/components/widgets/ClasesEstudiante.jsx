import { useState } from 'react';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { DIAS_SEMANA, hoyLocal } from '../../utils/fechas.js';
import { useAhora } from '../../hooks/useAhora.js';
import { COLORES_DIA } from '../../utils/horarioEscolar.js';
import { avisoEspacio } from '../../utils/movil.js';
import { ventanaAsistencia, inicioDeBloque, TEXTO_SESION, TEXTO_CONFIRMACION } from '../../utils/asistencia.js';
import '../../styles/widgets/EspacioEstudiante.css';

function Sesiones({ lista = [] }) {
  if (lista.length === 0) return null;
  const faltas = lista.filter((x) => x.estado === 'falta' || x.estado === 'denegada').length;
  return (
    <div className="widget-espacio-estudiante-sesiones" title="Asistencia por sesión">
      {lista.map((x) => (
        <span key={x.fecha} className={`widget-espacio-estudiante-sesion widget-espacio-estudiante-sesion-${x.estado}`} title={`${x.fecha} · ${TEXTO_SESION[x.estado] ?? ''}`} />
      ))}
      <span className="widget-espacio-estudiante-sesiones-faltas">{`${faltas} ${faltas === 1 ? 'falta' : 'faltas'}`}</span>
    </div>
  );
}

function Registro({ espacio, bloques, actual, ahora, hayClases }) {
  const { registrarIngreso, solicitarAsistencia } = useRegistros();
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { protocoloIngreso, ingresoHoy } = espacio.asistencia ?? { protocoloIngreso: false, ingresoHoy: null };
  const hoy = ahora.getDay();
  const deHoy = bloques.filter((b) => b.dia === hoy).sort((a, b) => a.inicio.localeCompare(b.inicio));

  async function ejecutar(accion) {
    setError('');
    setEnviando(true);
    try { await accion(); } catch (e) { setError(e?.mensaje ?? 'No se pudo registrar.'); } finally { setEnviando(false); }
  }

  let titulo = 'Registrar asistencia';
  let detalle = 'Se activa al iniciar cada clase: 15 minutos de tolerancia y hasta 30 con retardo.';
  let boton = null;
  let estado = null;
  if (!hayClases || deHoy.length === 0) {
    detalle = 'Hoy no tienes clases.';
  } else if (protocoloIngreso && !ingresoHoy) {
    titulo = 'Registrar ingreso al plantel';
    const ventana = ventanaAsistencia(deHoy[0].inicio, ahora);
    detalle = ventana
      ? `Tu primera clase empieza a las ${deHoy[0].inicio}. ${ventana.texto}${ventana.restan !== undefined ? ` · quedan ${ventana.restan} min` : ''}`
      : `Se abre a las ${deHoy[0].inicio}, con tu primera clase.`;
    boton = { texto: 'Registrar ingreso', activo: !!ventana && ventana.tipo !== 'cerrado', accion: () => registrarIngreso() };
    if (ventana?.tipo === 'cerrado') estado = 'Sin ingreso registrado: hoy no se te puede pasar lista. Acude a Coordinación.';
  } else if (actual) {
    const clase = espacio.clases.find((c) => c.materia === actual.id);
    const ventana = ventanaAsistencia(inicioDeBloque(deHoy.filter((b) => b.id === actual.id), actual), ahora);
    detalle = `${actual.materia} · ${ventana?.texto ?? ''}${ventana?.restan !== undefined ? ` · quedan ${ventana.restan} min` : ''}`;
    if (clase?.solicitudHoy) estado = TEXTO_CONFIRMACION[clase.solicitudHoy.confirmacion];
    else boton = { texto: 'Registrar asistencia', activo: !!ventana && ventana.tipo !== 'cerrado', accion: () => solicitarAsistencia(actual.id) };
  } else {
    detalle = 'No hay una clase en curso.';
  }

  return (
    <div className="widget-espacio-estudiante-tarjeta widget-espacio-estudiante-asistencia">
      <span className="widget-espacio-estudiante-titulo"><i className="ri-qr-scan-2-line" aria-hidden="true" /> {titulo}</span>
      <span className="widget-espacio-estudiante-detalle">{detalle}</span>
      {protocoloIngreso && ingresoHoy && <span className="widget-espacio-estudiante-nota">{`Ingreso de hoy: ${ingresoHoy.estatus === 'retardo' ? 'con retardo' : 'a tiempo'}`}</span>}
      {estado && <strong className="widget-espacio-estudiante-asistencia-estado">{estado}</strong>}
      {boton && (
        <button type="button" className="widget-espacio-estudiante-asistencia-boton" disabled={!boton.activo || enviando} onClick={() => ejecutar(boton.accion)}>
          {enviando ? 'Registrando…' : boton.texto}
        </button>
      )}
      {error && <span className="widget-espacio-estudiante-asistencia-error">{error}</span>}
      <span className="widget-espacio-estudiante-nota">El docente corrobora cada registro.</span>
    </div>
  );
}

export default function ClasesEstudiante() {
  const { MI_ESPACIO, CARGA_MI_ESPACIO, MATERIAS } = useRegistros();
  const ahora = useAhora();
  const aviso = avisoEspacio(MI_ESPACIO, CARGA_MI_ESPACIO);
  if (aviso) return <p className="widget-espacio-estudiante-aviso">{aviso}</p>;
  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;
  const sesiones = Object.fromEntries(MI_ESPACIO.clases.map((c) => [c.materia, c.sesiones ?? []]));
  const bloques = MI_ESPACIO.clases.flatMap((c) => c.horario.map((h) => ({ ...h, id: c.materia, materia: nombreMateria(c.materia), docente: c.docente })));
  const sinHorario = MI_ESPACIO.clases.filter((c) => c.horario.length === 0);
  const hoy = ahora.getDay();
  const hora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  const hayClases = MI_ESPACIO.ciclo.estado === 'en-curso' && !(MI_ESPACIO.ciclo.asuetos ?? []).includes(hoyLocal());
  const enCurso = (b) => hayClases && b.dia === hoy && hora >= b.inicio && hora < b.fin;
  const actual = bloques.find(enCurso);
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
              <Sesiones lista={sesiones[b.id]} />
            </div>
          ))}
        </section>
      ))}
      <Registro espacio={MI_ESPACIO} bloques={bloques} actual={actual} ahora={ahora} hayClases={hayClases} />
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
