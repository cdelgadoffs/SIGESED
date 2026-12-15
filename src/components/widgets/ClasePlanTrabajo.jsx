import { useState } from 'react';
import Modal from '../base/Modal.jsx';
import BotonS from '../base/BotonS.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import AsistenciaClase from './AsistenciaClase.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto, ordenarPorTexto } from '../../utils/registros.js';
import { DIAS_SEMANA, fechaCorta, hoyLocal } from '../../utils/fechas.js';
import { esAdministradorTI, ROL_COORDINADOR, ROL_DOCENTE } from '../../utils/permisos.js';
import { SUGERIDA_NP, TIPO_EXAMEN, dentroDeSemana, semanaDeExamenes, criteriosEfectivos, formatoPuntos, registrosDeClase, casillasActivas, casillasSinTarea, plazoDe, estadoPlazo, estadosDeAlumno, sugeridaDe, textoSugerida, valorCasilla, examenDeClase, semanaDeCierre } from '../../utils/planTrabajo.js';
import '../../styles/widgets/ClasePlanTrabajo.css';

const COLORES_CRITERIO = ['#0078d4', '#2e9e5b', '#d97706', '#c2417a', '#0f9bab', '#6b5bd6', '#8a6d3b', '#5b7083'];
const COLOR_EXAMEN = '#7a4fb5';
const ORDENES = [{ id: 'nombre', texto: 'Por nombre' }, { id: 'sugerida', texto: 'Sugerida, menor primero' }];
const TEXTO_ESTADO = { entregada: 'Entregada', justificada: 'Justificada', 'sin-entrega': 'Sin entrega', pendiente: 'Sin registrar', st: 'Sin tarea' };

function valorOrden(s) {
  if (s?.sugerida === SUGERIDA_NP) return -1;
  return typeof s?.sugerida === 'number' ? s.exacta ?? s.sugerida : 99;
}

export default function ClasePlanTrabajo() {
  const { PLAN_TRABAJO, ESTUDIANTES, GRUPOS, MATERIAS, PERSONAL, CICLOS, SEMANAS_CICLO, programarCasilla, programarDiaEntrega } = useRegistros();
  const { puede, cuentaActiva, rolesSesion, rolActivo } = useAuth();
  const { registroSeleccionadoId, setEdicionPlanTrabajo, edicionPlanTrabajo } = useUI();
  const [avisoTI, setAvisoTI] = useState(null);
  const [abiertos, setAbiertos] = useState([]);
  const [orden, setOrden] = useState('nombre');
  const [programando, setProgramando] = useState(null);
  const [errorProgramacion, setErrorProgramacion] = useState(null);
  const clase = PLAN_TRABAJO.clases.find((c) => c.id === registroSeleccionadoId);
  if (clase && !puede('planTrabajo', 'editar') && clase.docenteId !== cuentaActiva?.usuario) return <p className="widget-clase-plan-mensaje widget-clase-plan">Elige una de tus materias de la lista.</p>;
  if (!clase) return <p className="widget-clase-plan-mensaje widget-clase-plan">La materia ya no está disponible en este ciclo.</p>;

  const materia = MATERIAS.find((m) => m.id === clase.materia);
  const grupo = GRUPOS.find((g) => g.id === clase.grupoId);
  const docente = PERSONAL.find((p) => p.id === clase.docenteId);
  const ciclo = CICLOS.find((c) => c.id === PLAN_TRABAJO.cicloId);
  const criterios = criteriosEfectivos(PLAN_TRABAJO.criterios, clase.docenteId, clase.materia);
  const normales = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  const registros = registrosDeClase(PLAN_TRABAJO.registros, clase);
  const sinTarea = registrosDeClase(PLAN_TRABAJO.sinTarea, clase);
  const alumnos = ordenarPorTexto(ESTUDIANTES.filter((e) => clase.alumnos.includes(e.id)), nombreCompleto);
  const editable = (esAdministradorTI(rolesSesion) || (rolesSesion.includes(ROL_DOCENTE) && rolActivo(ROL_DOCENTE) && clase.docenteId === cuentaActiva?.usuario))
    && ciclo?.iniciado && !ciclo?.cerrado;
  const enCaptura = edicionPlanTrabajo?.tipo === 'captura' && edicionPlanTrabajo.claseId === clase.id ? edicionPlanTrabajo : null;
  const semanaExamenes = semanaDeExamenes(ciclo, SEMANAS_CICLO);
  const esTI = esAdministradorTI(rolesSesion);
  const reprogramados = examenDeClase(PLAN_TRABAJO, clase).reprogramados;
  const tiempoDeExamen = dentroDeSemana(semanaExamenes, hoyLocal()) || (reprogramados.size > 0 && dentroDeSemana(semanaDeCierre(ciclo), hoyLocal()));
  const criteriosColor = [...normales.map((c, i) => ({ ...c, color: COLORES_CRITERIO[i % COLORES_CRITERIO.length] })), ...criterios.filter((c) => c.tipo === TIPO_EXAMEN).map((c) => ({ ...c, color: COLOR_EXAMEN }))];
  const conSugerida = alumnos.map((e) => ({ e, sugerida: sugeridaDe(PLAN_TRABAJO.sugeridas, e.id, clase.materia) }));
  const alumnosOrdenados = orden === 'sugerida' ? [...conSugerida].sort((a, b) => valorOrden(a.sugerida) - valorOrden(b.sugerida)) : conSugerida;
  const hoy = hoyLocal();
  const plazoDeClase = (criterio, numero) => plazoDe(PLAN_TRABAJO.programacion, clase, criterio, numero);
  const coordina = rolesSesion.filter(rolActivo).includes(ROL_COORDINADOR) || esTI;
  const semanasClase = (ciclo?.semanas ?? []).filter((s) => s.numero >= 1 && s.numero <= 6);
  const criterioProgramando = normales.find((c) => c.nombre === programando);
  const datosClase = { grupoId: clase.grupoId, materia: clase.materia, docenteId: clase.docenteId };
  async function moverCasilla(criterio, numero, semana) {
    setErrorProgramacion(null);
    try {
      await programarCasilla({ ...datosClase, criterio, numero, semana });
    } catch (e) {
      setErrorProgramacion(e?.mensaje ?? 'No se pudo programar.');
    }
  }
  async function cambiarDia(dia) {
    setErrorProgramacion(null);
    try {
      await programarDiaEntrega({ ...datosClase, dia });
    } catch (e) {
      setErrorProgramacion(e?.mensaje ?? 'No se pudo cambiar el día de entrega.');
    }
  }
  const abrirExamen = (c) => {
    const destino = { tipo: 'captura', claseId: clase.id, criterio: c.nombre, numero: 1 };
    if (tiempoDeExamen) setEdicionPlanTrabajo(destino);
    else setAvisoTI(destino);
  };

  return (
    <div className="widget-clase-plan">
      <div className="widget-clase-plan-cabecera">
        <h2>{materia?.nombre ?? clase.materia}</h2>
        <p>{[grupo?.nombre, materia?.clave, nombreCompleto(docente ?? {}), `${alumnos.length} alumnos`].filter(Boolean).join(' · ')}</p>
      </div>

      {criterios.length === 0 ? (
        <p className="widget-clase-plan-aviso">Coordinación aún no define los criterios de evaluación de este docente.</p>
      ) : (
        <>
          <p className="widget-clase-plan-titulo">Registros por criterio</p>
          <div className="widget-clase-plan-criterios">
            {criterios.map((c) => {
              if (c.tipo === TIPO_EXAMEN) {
                const delExamen = registros.filter((r) => r.criterio === c.nombre);
                const presentaron = delExamen.filter((r) => r.estatus === 'entregada').length;
                const activa = enCaptura?.criterio === c.nombre;
                return (
                  <div key={c.nombre} className="widget-clase-plan-criterio widget-clase-plan-criterio-examen">
                    <div className="widget-clase-plan-criterio-encabezado">
                      <span>{c.nombre}</span>
                      <span className="widget-clase-plan-criterio-porcentaje">{`${c.porcentaje} %`}</span>
                    </div>
                    <p>{c.cantidad ? `${c.cantidad} preguntas · ${formatoPuntos(valorCasilla(c))} pts por acierto` : 'Coordinación aún no define el número de preguntas.'}</p>
                    <p>{semanaExamenes ? `Semana de exámenes: ${fechaCorta(semanaExamenes.inicio)} al ${fechaCorta(semanaExamenes.fin)}` : 'El ciclo no tiene semana de exámenes configurada.'}</p>
                    <div className="widget-clase-plan-casillas">
                      <button
                        type="button"
                        className={'widget-clase-plan-casilla widget-clase-plan-casilla-examen' + (delExamen.length > 0 ? ' widget-clase-plan-casilla-aplicada' : '') + (activa ? ' widget-clase-plan-casilla-activa' : '')}
                        disabled={!editable || !c.cantidad || !semanaExamenes || (!tiempoDeExamen && !esTI)}
                        title={tiempoDeExamen || esTI ? (reprogramados.size > 0 && !dentroDeSemana(semanaExamenes, hoyLocal()) ? `Capturar el examen reprogramado (${reprogramados.size})` : 'Capturar los aciertos del examen') : 'Se habilita en la semana de exámenes'}
                        onClick={() => abrirExamen(c)}
                      >
                        <span className="widget-clase-plan-casilla-numero">{delExamen.length > 0 ? 'Examen capturado' : 'Capturar examen'}</span>
                        <span className="widget-clase-plan-casilla-avance">{delExamen.length > 0 ? `${presentaron}/${alumnos.length} presentaron` : (tiempoDeExamen ? 'disponible' : 'fuera de la semana de exámenes')}</span>
                      </button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={c.nombre} className="widget-clase-plan-criterio">
                  <div className="widget-clase-plan-criterio-encabezado">
                    <span>{c.nombre}</span>
                    <span className="widget-clase-plan-criterio-acciones">
                      {coordina && ciclo?.iniciado && !ciclo?.cerrado && <button type="button" className="widget-clase-plan-programar" onClick={() => { setProgramando(c.nombre); setErrorProgramacion(null); }}><i className="ri-calendar-schedule-line" aria-hidden="true" /> Programar</button>}
                      <span className="widget-clase-plan-criterio-porcentaje">{`${c.porcentaje} %`}</span>
                    </span>
                  </div>
                  <p>{casillasActivas(c, sinTarea) === c.cantidad ? `${c.cantidad} registros de ${formatoPuntos(valorCasilla(c, sinTarea))} pts` : `${casillasActivas(c, sinTarea)} de ${c.cantidad} activos · ${formatoPuntos(valorCasilla(c, sinTarea))} pts c/u`}</p>
                  <div className="widget-clase-plan-casillas">
                    {Array.from({ length: c.cantidad }, (_, i) => i + 1).map((numero) => {
                      const deCasilla = registros.filter((r) => r.criterio === c.nombre && r.numero === numero);
                      const entregaron = deCasilla.filter((r) => r.estatus === 'entregada').length;
                      const activa = enCaptura?.criterio === c.nombre && enCaptura?.numero === numero;
                      const st = casillasSinTarea(sinTarea, c).has(numero);
                      const plazo = plazoDeClase(c.nombre, numero);
                      const estado = estadoPlazo(plazo, hoy);
                      const vencida = estado === 'vencida';
                      const programada = estado === 'programada' || estado === 'sin-calendario';
                      return (
                        <button
                          key={numero}
                          type="button"
                          className={'widget-clase-plan-casilla' + (deCasilla.length > 0 ? ' widget-clase-plan-casilla-aplicada' : '') + (st ? ' widget-clase-plan-casilla-st' : '') + (vencida ? ' widget-clase-plan-casilla-vencida' : '') + (programada ? ' widget-clase-plan-casilla-programada' : '') + (estado === 'abierta' && !st ? ' widget-clase-plan-casilla-abierta' : '') + (activa ? ' widget-clase-plan-casilla-activa' : '')}
                          disabled={!editable || (programada && !esTI)}
                          title={[`${c.nombre} ${numero}`, plazo?.abre ? `semana ${plazo.semana}: ${fechaCorta(plazo.abre)} al ${fechaCorta(plazo.cierra)}` : 'sin semana en el calendario', st ? 'sin tarea: no cuenta' : (deCasilla.length > 0 ? `${entregaron} de ${alumnos.length} entregaron` : 'sin registrar'), vencida ? 'plazo terminado' : (programada ? 'aún no se abre' : '')].filter(Boolean).join(' · ')}
                          onClick={() => setEdicionPlanTrabajo({ tipo: 'captura', claseId: clase.id, criterio: c.nombre, numero })}
                        >
                          <span className="widget-clase-plan-casilla-numero">{numero}</span>
                          <span className="widget-clase-plan-casilla-avance">{st ? 'ST' : (deCasilla.length > 0 ? `${entregaron}/${alumnos.length}` : '—')}</span>
                          <span className="widget-clase-plan-casilla-semana">{plazo ? `Sem ${plazo.semana}` : ''}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {ciclo?.estado === 'en-curso' && <AsistenciaClase clase={clase} alumnos={alumnos} puedeConfirmar={editable || coordina} />}

          <div className="widget-clase-plan-avance-cabecera">
            <p className="widget-clase-plan-titulo">Avance por alumno</p>
            <div className="widget-clase-plan-orden">
              {ORDENES.map((o) => (
                <button key={o.id} type="button" className={orden === o.id ? 'widget-clase-plan-orden-activo' : undefined} onClick={() => setOrden(o.id)}>{o.texto}</button>
              ))}
            </div>
          </div>
          <div className="widget-clase-plan-leyenda">
            {criteriosColor.map((c) => (
              <span key={c.nombre}><i style={{ background: c.color }} />{`${c.nombre} ${c.porcentaje} %`}</span>
            ))}
          </div>
          <div className="widget-clase-plan-alumnos">
            {alumnosOrdenados.map(({ e, sugerida }) => {
              const reprobada = sugerida?.sugerida === SUGERIDA_NP || (typeof sugerida?.sugerida === 'number' && sugerida.sugerida < 7);
              const abierto = abiertos.includes(e.id);
              const parte = (c) => sugerida?.porCriterio?.find((p) => p.criterio === c.nombre);
              return (
                <div key={e.id} className={'widget-clase-plan-alumno-fila' + (abierto ? ' widget-clase-plan-alumno-abierto' : '')}>
                  <button type="button" className="widget-clase-plan-alumno-resumen" onClick={() => setAbiertos((a) => (a.includes(e.id) ? a.filter((x) => x !== e.id) : [...a, e.id]))}>
                    <i className={abierto ? 'ri-arrow-down-s-line' : 'ri-arrow-right-s-line'} aria-hidden="true" />
                    <span className="widget-clase-plan-alumno-nombre">{nombreCompleto(e)}</span>
                    <span className="widget-clase-plan-barra" aria-hidden="true">
                      {criteriosColor.map((c) => (
                        <span key={c.nombre} className="widget-clase-plan-barra-tramo" style={{ flexGrow: Number(c.porcentaje) || 0 }} title={`${c.nombre} · ${formatoPuntos(parte(c)?.obtenido ?? 0)} / ${c.porcentaje}`}>
                          <span style={{ width: `${Math.min(100, ((parte(c)?.obtenido ?? 0) / (Number(c.porcentaje) || 1)) * 100)}%`, background: c.color }} />
                        </span>
                      ))}
                    </span>
                    <span className="widget-clase-plan-acumulado">{`${formatoPuntos(sugerida?.acumulado ?? 0)} %`}</span>
                    <span
                      className={'widget-clase-plan-chip' + (reprobada ? ' widget-clase-plan-chip-reprobada' : '')}
                      title={typeof sugerida?.exacta === 'number' ? `Sugerida · exacta ${sugerida.exacta}` : 'Sugerida'}
                    >
                      {textoSugerida(sugerida?.sugerida)}
                    </span>
                  </button>
                  {abierto && (
                    <div className="widget-clase-plan-detalle">
                      {criteriosColor.map((c) => {
                        const estados = estadosDeAlumno(c, registros, sinTarea, e.id, (n) => plazoDeClase(c.nombre, n), hoy);
                        return (
                          <div key={c.nombre} className="widget-clase-plan-mini" style={{ borderTopColor: c.color }}>
                            <div className="widget-clase-plan-mini-encabezado">
                              <span>{c.nombre}</span>
                              <strong>{`${formatoPuntos(parte(c)?.obtenido ?? 0)} / ${c.porcentaje}`}</strong>
                            </div>
                            {c.tipo === TIPO_EXAMEN ? (
                              <p className="widget-clase-plan-mini-examen">
                                {estados[0].estado === 'entregada' ? `${estados[0].aciertos ?? 0} de ${c.cantidad} aciertos` : ({ pendiente: 'Sin capturar', reprogramar: 'Reprogramado' }[estados[0].estado] ?? 'No presentó')}
                              </p>
                            ) : (
                              <div className="widget-clase-plan-puntos">
                                {estados.map((x) => (
                                  <span key={x.numero} className={`widget-clase-plan-punto widget-clase-plan-punto-${x.estado}`} title={`${c.nombre} ${x.numero} · ${TEXTO_ESTADO[x.estado]}${x.fecha ? ` · ${fechaCorta(x.fecha)}` : ''}`}>{x.numero}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      <Modal abierto={!!criterioProgramando} titulo={`Programar ${criterioProgramando?.nombre ?? ''}`} onCerrar={() => setProgramando(null)}>
        {criterioProgramando && (
          <div className="widget-clase-plan-programacion">
            <p className="widget-clase-plan-programacion-nota">
              {criterioProgramando.entregaProgramada
                ? `Entrega programada: cada registro se deja el ${DIAS_SEMANA[clase.diaEntrega]?.toLowerCase()} de su semana y se recibe hasta 7 días después.`
                : 'Cada registro solo se captura dentro de su semana.'}
              {' Solo se mueven los que aún no se abren y hacia semanas que no han empezado.'}
            </p>
            {criterioProgramando.entregaProgramada && (
              <div className="widget-clase-plan-programacion-dia">
                <span>Día de entrega</span>
                {coordina ? (
                  <ListaExpandible
                    valorActual={clase.diaPersonalizado ? clase.diaEntrega : 'horario'}
                    etiquetaActual={clase.diaPersonalizado ? DIAS_SEMANA[clase.diaEntrega] : `${DIAS_SEMANA[clase.diaEntrega]} (según el horario)`}
                    opciones={[{ id: 'horario', label: 'Según el horario' }, ...DIAS_SEMANA.map((d, i) => ({ id: i, label: d }))]}
                    onSeleccionar={(id) => cambiarDia(id === 'horario' ? null : id)}
                  />
                ) : <strong>{`${DIAS_SEMANA[clase.diaEntrega]}${clase.diaPersonalizado ? ' (lo fijó Coordinación)' : ' (según el horario)'}`}</strong>}
              </div>
            )}
            {Array.from({ length: criterioProgramando.cantidad }, (_, i) => i + 1).map((numero) => {
              const plazo = plazoDeClase(criterioProgramando.nombre, numero);
              const yaAbrio = plazo?.abre && hoy >= plazo.abre;
              return (
                <div key={numero} className="widget-clase-plan-programacion-fila">
                  <span>{`${criterioProgramando.nombre} ${numero}`}</span>
                  <div className="widget-clase-plan-programacion-semanas">
                    {semanasClase.map((s) => (
                      <button
                        key={s.numero}
                        type="button"
                        title={`Semana ${s.numero}: ${fechaCorta(s.inicio)} al ${fechaCorta(s.fin)}`}
                        className={plazo?.semana === s.numero ? 'widget-clase-plan-programacion-actual' : undefined}
                        disabled={plazo?.semana === s.numero || s.numero < (criterioProgramando.semanaInicio ?? 1) || (!esTI && (yaAbrio || hoy >= s.inicio))}
                        onClick={() => moverCasilla(criterioProgramando.nombre, numero, s.numero)}
                      >
                        {s.numero}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            {errorProgramacion && <p className="widget-clase-plan-programacion-error">{errorProgramacion}</p>}
          </div>
        )}
      </Modal>
      <Modal abierto={!!avisoTI} titulo="Fuera de la semana de exámenes" onCerrar={() => setAvisoTI(null)}>
        <p className="widget-clase-plan-modal">Como Administrador TI puedes capturar el examen fuera de la semana de exámenes. Para los demás roles está bloqueado; la captura quedará marcada como hecha por TI en la hoja y cambiará la calificación sugerida de los alumnos.</p>
        <div className="widget-clase-plan-modal-acciones">
          <BotonS variant="claro" onClick={() => setAvisoTI(null)}>Cancelar</BotonS>
          <BotonS variant="claro" onClick={() => { setEdicionPlanTrabajo(avisoTI); setAvisoTI(null); }}>Continuar</BotonS>
        </div>
      </Modal>
    </div>
  );
}
