import { useEffect, useRef, useState } from 'react';
import CampoFormulario from '../base/CampoFormulario.jsx';
import CampoTexto from '../base/CampoTexto.jsx';
import Checkbox from '../base/Checkbox.jsx';
import Textarea from '../base/Textarea.jsx';
import BotonS from '../base/BotonS.jsx';
import MarcoFormulario from './MarcoFormulario.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { filtrarEstudiantes, nombreCompleto, registroActivo, segunEstado } from '../../utils/registros.js';
import { inscripcionDelEstudiante } from '../../utils/inscripciones.js';
import { CALIFICACION_MAXIMA, CALIFICACION_MINIMA, ajustarCalificacion, calificacionValida, evaluacionDe, materiasInscritas } from '../../utils/evaluaciones.js';
import { acreditadasFuera } from '../../utils/kardex.js';
import { SUGERIDA_NP, examenDeClase, sugeridaDe } from '../../utils/planTrabajo.js';
import { esAdministradorTI } from '../../utils/permisos.js';
import '../../styles/widgets/FormularioEvaluacion.css';

function desdeEvaluacion(evaluacion) {
  return {
    calificaciones: Object.fromEntries((evaluacion?.calificaciones ?? []).map((c) => [c.materia, String(c.calificacion)])),
    motivos: Object.fromEntries((evaluacion?.calificaciones ?? []).filter((c) => c.motivo).map((c) => [c.materia, c.motivo])),
    observaciones: evaluacion?.observaciones ?? '',
  };
}

function igual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function Captura({ alumno, cicloId, evaluacion, materias, acreditadas, ajenas, sugeridas, bloqueos }) {
  const { guardarEvaluacion, guardarBorrador, obtenerBorrador, eliminarBorrador } = useRegistros();
  const [base] = useState(() => desdeEvaluacion(evaluacion));
  const clave = `formularioEvaluacion:${cicloId}:${alumno.id}`;
  const [form, setForm] = useState(base);
  const motivos = form.motivos ?? {};
  const [restaurado, setRestaurado] = useState(false);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const { materiaResaltada } = useUI();
  const resaltadaRef = useRef(null);

  useEffect(() => {
    resaltadaRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [materiaResaltada, restaurado]);

  useEffect(() => {
    let cancelado = false;
    obtenerBorrador(clave)
      .catch(() => null)
      .then((borrador) => {
        if (cancelado) return;
        if (borrador) setForm(borrador);
        setRestaurado(true);
      });
    return () => {
      cancelado = true;
    };
  }, [clave, obtenerBorrador]);

  useEffect(() => {
    if (!restaurado) return undefined;
    const temporizador = setTimeout(() => {
      (igual(form, base) ? eliminarBorrador(clave) : guardarBorrador(clave, form)).catch(() => {});
    }, 400);
    return () => clearTimeout(temporizador);
  }, [form, restaurado, base, clave, guardarBorrador, eliminarBorrador]);

  function cambiar(cambios) {
    setForm((f) => ({ ...f, ...cambios }));
    setError(null);
  }

  function marcar(materia, marcada) {
    const calificaciones = { ...form.calificaciones };
    if (marcada) calificaciones[materia] = calificaciones[materia] || '10';
    else delete calificaciones[materia];
    cambiar({ calificaciones });
  }

  const marcadas = materias.filter((m) => m.id in form.calificaciones);
  const fueraDeRango = marcadas.some((m) => form.calificaciones[m.id] !== '' && !calificacionValida(form.calificaciones[m.id]));
  const completas = marcadas.length > 0 && marcadas.every((m) => calificacionValida(form.calificaciones[m.id]));
  const sugeridaDeMateria = (id) => sugeridas.get(id) ?? null;
  const difiere = (id) => {
    const sugerida = sugeridaDeMateria(id);
    const valor = form.calificaciones[id];
    if (sugerida === null || valor === undefined || valor === '') return false;
    return sugerida === SUGERIDA_NP || Number(valor) !== sugerida;
  };
  const pideMotivo = (id) => !ajenas.has(id) && difiere(id);
  const faltanMotivos = marcadas.filter((m) => pideMotivo(m.id) && form.calificaciones[m.id] !== base.calificaciones[m.id] && !(motivos[m.id] ?? '').trim());
  const puedeConfirmar = restaurado && completas && faltanMotivos.length === 0 && !igual(form, base) && !ocupado;

  async function confirmar() {
    setOcupado(true);
    setError(null);
    await eliminarBorrador(clave).catch(() => {});
    try {
      await guardarEvaluacion(alumno.id, cicloId, {
        calificaciones: marcadas.map((m) => ({
          materia: m.id,
          calificacion: Number(form.calificaciones[m.id]),
          motivo: difiere(m.id) ? (motivos[m.id] ?? '').trim() : '',
        })),
        observaciones: form.observaciones,
      });
    } catch (e) {
      guardarBorrador(clave, form).catch(() => {});
      setError(e?.mensaje ?? 'No se pudo guardar la evaluación.');
      setOcupado(false);
    }
  }

  return (
    <MarcoFormulario
      error={error}
      textoConfirmar="Guardar"
      puedeConfirmar={puedeConfirmar}
      onConfirmar={confirmar}
    >
      <CampoFormulario etiqueta="Alumno(a)">
        <CampoTexto value={nombreCompleto(alumno)} disabled />
      </CampoFormulario>
      <CampoFormulario
        etiqueta="Materias y calificaciones"
        requerido
        error={fueraDeRango ? `Las calificaciones van de ${CALIFICACION_MINIMA} a ${CALIFICACION_MAXIMA}.` : (faltanMotivos.length > 0 ? 'Escribe el motivo de las calificaciones que no coinciden con la sugerida.' : null)}
      >
        <div className="widget-formulario-evaluacion-materias">
          {materias.map((m) => {
            const marcada = m.id in form.calificaciones;
            if (acreditadas.has(m.id)) {
              return (
                <div key={m.id} className="widget-formulario-evaluacion-materia">
                  <Checkbox checked={false} disabled label={m.nombre} onChange={() => {}} />
                  <span className="widget-formulario-evaluacion-acreditada">Ya registrada en el kárdex</span>
                </div>
              );
            }
            if (bloqueos.has(m.id)) {
              return (
                <div key={m.id} className="widget-formulario-evaluacion-materia">
                  <Checkbox checked={marcada} disabled label={m.nombre} onChange={() => {}} />
                  <span className="widget-formulario-evaluacion-bloqueada">{bloqueos.get(m.id)}</span>
                </div>
              );
            }
            if (ajenas.has(m.id)) {
              return (
                <div key={m.id} className="widget-formulario-evaluacion-materia">
                  <Checkbox checked={marcada} disabled label={m.nombre} onChange={() => {}} />
                  <span className="widget-formulario-evaluacion-acreditada">{marcada ? `${form.calificaciones[m.id]} · la captura otro docente` : 'La captura otro docente'}</span>
                </div>
              );
            }
            const sugerida = sugeridaDeMateria(m.id);
            return (
              <div key={m.id} ref={m.id === materiaResaltada ? resaltadaRef : undefined} className={'widget-formulario-evaluacion-bloque' + (m.id === materiaResaltada ? ' widget-formulario-evaluacion-resaltada' : '')}>
              <div className="widget-formulario-evaluacion-materia">
                <Checkbox checked={marcada} label={m.nombre} onChange={(v) => marcar(m.id, v)} />
                {sugerida !== null && (
                  <button
                    type="button"
                    className={'widget-formulario-evaluacion-sugerida' + (sugerida === SUGERIDA_NP ? ' widget-formulario-evaluacion-sugerida-np' : '')}
                    title={sugerida === SUGERIDA_NP ? 'NP por faltas: si capturas calificación, explica el motivo' : 'Calculada con el plan de trabajo; un clic la usa'}
                    disabled={sugerida === SUGERIDA_NP}
                    onClick={() => cambiar({ calificaciones: { ...form.calificaciones, [m.id]: String(sugerida) } })}
                  >
                    {`Sugerida ${sugerida}`}
                  </button>
                )}
                <div className="widget-formulario-evaluacion-calificacion">
                  <CampoTexto
                    tipo="number"
                    value={form.calificaciones[m.id] ?? ''}
                    disabled={!marcada}
                    placeholder="–"
                    ariaLabel={`Calificación de ${m.nombre}`}
                    onChange={(v) => cambiar({ calificaciones: { ...form.calificaciones, [m.id]: ajustarCalificacion(v) } })}
                  />
                </div>
              </div>
              {marcada && pideMotivo(m.id) && (
                <div className="widget-formulario-evaluacion-motivo">
                  <CampoTexto
                    value={motivos[m.id] ?? ''}
                    placeholder={`Motivo: no coincide con la sugerida (${sugerida})…`}
                    ariaLabel={`Motivo de ${m.nombre}`}
                    onChange={(v) => cambiar({ motivos: { ...motivos, [m.id]: v.slice(0, 300) } })}
                  />
                </div>
              )}
              </div>
            );
          })}
        </div>
      </CampoFormulario>
      <CampoFormulario etiqueta="Observaciones">
        <Textarea value={form.observaciones} onChange={(v) => cambiar({ observaciones: v })} placeholder="Observaciones del alumno(a)…" />
      </CampoFormulario>
    </MarcoFormulario>
  );
}

export default function FormularioEvaluacion() {
  const { ESTUDIANTES, GRUPOS, EVALUACIONES, KARDEX, MATERIAS, INSCRIPCIONES, CICLOS, cicloActivoId, CARGA, PLAN_TRABAJO } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, abrirPanelControl, filtroEstado } = useUI();
  const { puede, cuentaActiva, rolesSesion } = useAuth();
  const alumno = registroActivo(segunEstado(filtrarEstudiantes(ESTUDIANTES, GRUPOS, terminoBusqueda), filtroEstado), registroSeleccionadoId);

  let mensaje = null;
  if (!cicloActivoId) mensaje = 'Crea la calendarización anual de ciclos escolares para poder capturar evaluaciones.';
  else if (!alumno) mensaje = CARGA.estudiantes.cargando ? 'Cargando…' : 'Elige un estudiante de la lista.';

  if (mensaje) {
    return (
      <div className="widget-formulario-evaluacion-mensaje">
        <p>{mensaje}</p>
        {!cicloActivoId && <BotonS variant="claro" onClick={() => abrirPanelControl('calendarizacion')}>Ir al Panel de control</BotonS>}
      </div>
    );
  }

  const grupo = GRUPOS.find((g) => g.id === alumno.grupo);
  if (!grupo) {
    return <div className="widget-formulario-evaluacion-mensaje"><p>Asigna un grupo a este estudiante para poder capturar sus calificaciones.</p></div>;
  }
  const ciclo = CICLOS.find((c) => c.id === cicloActivoId);
  if (!ciclo?.iniciado) {
    return <div className="widget-formulario-evaluacion-mensaje"><p>{`El ciclo ${cicloActivoId} aún no se inicia. Las evaluaciones se capturan cuando el ciclo está iniciado (en Inicio).`}</p></div>;
  }
  const materias = materiasInscritas(MATERIAS, INSCRIPCIONES, cicloActivoId, alumno);
  if (materias.length === 0) {
    return <div className="widget-formulario-evaluacion-mensaje"><p>{`El grupo ${grupo.nombre} no tiene materias inscritas en el ciclo ${cicloActivoId}.`}</p></div>;
  }

  const evaluacion = evaluacionDe(EVALUACIONES, alumno.id, cicloActivoId);
  const ajenas = new Set(puede('evaluaciones', 'editar') ? [] : (inscripcionDelEstudiante(INSCRIPCIONES, cicloActivoId, alumno)?.materias ?? [])
    .filter((m) => m.docenteId !== cuentaActiva?.usuario)
    .map((m) => m.materia));
  const bloqueos = new Map();
  if (!esAdministradorTI(rolesSesion) && PLAN_TRABAJO.cicloId === cicloActivoId) {
    materias.filter((m) => !ajenas.has(m.id)).forEach((m) => {
      const clase = PLAN_TRABAJO.clases.find((c) => c.materia === m.id && c.alumnos.includes(alumno.id));
      if (!clase) return;
      const examen = examenDeClase(PLAN_TRABAJO, clase);
      if (examen.reprogramados.has(alumno.id)) bloqueos.set(m.id, 'Examen por reprogramar: captúralo antes de calificar');
      else if (!examen.completo) bloqueos.set(m.id, 'Primero registra el examen de todo el grupo');
    });
  }
  return (
    <Captura
      key={`${cicloActivoId}:${alumno.id}:${evaluacion?.version ?? 0}`}
      bloqueos={bloqueos}
      alumno={alumno}
      cicloId={cicloActivoId}
      evaluacion={evaluacion}
      materias={materias}
      ajenas={ajenas}
      sugeridas={new Map(materias.map((m) => [m.id, PLAN_TRABAJO.cicloId === cicloActivoId ? sugeridaDe(PLAN_TRABAJO.sugeridas, alumno.id, m.id)?.sugerida ?? null : null]))}
      acreditadas={acreditadasFuera(KARDEX.find((k) => k.estudianteId === alumno.id), cicloActivoId)}
    />
  );
}
