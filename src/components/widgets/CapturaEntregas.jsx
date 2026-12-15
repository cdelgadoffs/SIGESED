import { useState } from 'react';
import CampoTexto from '../base/CampoTexto.jsx';
import BadgeDinamico from '../base/BadgeDinamico.jsx';
import BotonS from '../base/BotonS.jsx';
import Checkbox from '../base/Checkbox.jsx';
import MarcoFormulario from './MarcoFormulario.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto, ordenarPorTexto } from '../../utils/registros.js';
import { fechaCorta, hoyLocal } from '../../utils/fechas.js';
import { TIPO_EXAMEN, criteriosEfectivos, dentroDeSemana, formatoPuntos, registrosDeClase, semanaDeExamenes, casillasActivas, casillasSinTarea, plazoDe, estadoPlazo, estatusPermitidos, ESTATUS_SIN_ENTREGA, ESTATUS_JUSTIFICADA, ESTATUS_REPROGRAMAR, semanaDeCierre, tonoEstatus, valorCasilla } from '../../utils/planTrabajo.js';
import { esAdministradorTI } from '../../utils/permisos.js';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/widgets/CapturaEntregas.css';

function Captura({ clase, criterio, numero }) {
  const { PLAN_TRABAJO, ESTUDIANTES, ESTATUS_ENTREGA, CICLOS, SEMANAS_CICLO, registrarEntregas, marcarSinTarea } = useRegistros();
  const { rolesSesion } = useAuth();
  const examen = criterio.tipo === TIPO_EXAMEN;
  const { setEdicionPlanTrabajo } = useUI();
  const alumnos = ordenarPorTexto(ESTUDIANTES.filter((e) => clase.alumnos.includes(e.id)), nombreCompleto);
  const previos = registrosDeClase(PLAN_TRABAJO.registros, clase).filter((r) => r.criterio === criterio.nombre && r.numero === numero);
  const ciclo = CICLOS.find((c) => c.id === PLAN_TRABAJO.cicloId);
  const sinTarea = registrosDeClase(PLAN_TRABAJO.sinTarea, clase);
  const esST = !examen && casillasSinTarea(sinTarea, criterio).has(numero);
  const activas = casillasActivas(criterio, sinTarea);
  const [stMarcada, setStMarcada] = useState(esST);
  const [enfocado, setEnfocado] = useState(null);
  const esTI = esAdministradorTI(rolesSesion);
  const plazo = examen ? null : plazoDe(PLAN_TRABAJO.programacion, clase, criterio.nombre, numero);
  const estadoDelPlazo = examen ? 'abierta' : estadoPlazo(plazo, hoyLocal());
  const vencida = estadoDelPlazo === 'vencida';
  const vence = plazo?.cierra;
  const bloqueada = vencida && !esTI;
  const estatusPrevio = (id) => previos.find((r) => r.estudianteId === id)?.estatus ?? (vencida ? ESTATUS_SIN_ENTREGA : null);
  const puedeJustificar = (id) => criterio.justificable && estatusPrevio(id) === ESTATUS_SIN_ENTREGA;
  const [estatus, setEstatus] = useState(() => Object.fromEntries(alumnos.map((e) => [e.id, previos.find((r) => r.estudianteId === e.id)?.estatus ?? null])));
  const [aciertos, setAciertos] = useState(() => Object.fromEntries(alumnos.map((e) => {
    const previo = previos.find((r) => r.estudianteId === e.id)?.aciertos;
    return [e.id, previo === null || previo === undefined ? '' : String(previo)];
  })));
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [cambio, setCambio] = useState(false);
  const orden = estatusPermitidos(ESTATUS_ENTREGA, criterio);
  const valor = valorCasilla(criterio, sinTarea);
  const marcados = alumnos.filter((e) => estatus[e.id]);
  const hoy = hoyLocal();
  let errorFecha = null;
  const soloReprogramados = examen && !esTI && !dentroDeSemana(semanaDeExamenes(ciclo, SEMANAS_CICLO), hoy) && dentroDeSemana(semanaDeCierre(ciclo), hoy);
  const previoDe = (id) => previos.find((r) => r.estudianteId === id)?.estatus ?? null;
  if (examen) {
    if (soloReprogramados) {
      if (!alumnos.some((e) => previoDe(e.id) === ESTATUS_REPROGRAMAR)) errorFecha = 'En la semana de cierre solo se captura el examen de los alumnos marcados para reprogramar.';
    } else if (!esTI && !dentroDeSemana(semanaDeExamenes(ciclo, SEMANAS_CICLO), hoy)) errorFecha = 'El examen solo se captura en la semana de exámenes.';
  } else if (!esTI && estadoDelPlazo === 'programada') errorFecha = `Este registro se abre el ${fechaCorta(plazo.abre)}.`;
  else if (!esTI && estadoDelPlazo === 'sin-calendario') errorFecha = 'El ciclo no tiene configurada la semana de este registro.';
  const fueraDeSemana = bloqueada && marcados.some((e) => estatus[e.id] !== ESTATUS_JUSTIFICADA && estatus[e.id] !== estatusPrevio(e.id));
  const aciertosValidos = (id) => /^\d+$/.test(aciertos[id]) && Number(aciertos[id]) <= criterio.cantidad;
  const faltanAciertos = examen && marcados.some((e) => estatus[e.id] === 'entregada' && !aciertosValidos(e.id));
  const puntosDe = (id, factor) => (examen && factor === 1 ? (aciertosValidos(id) ? (Number(aciertos[id]) / criterio.cantidad) * criterio.porcentaje : null) : (examen ? criterio.porcentaje : valor) * factor);

  function marcar(id, valorNuevo) {
    setEnfocado(valorNuevo === 'entregada' ? id : null);
    setEstatus((x) => ({ ...x, [id]: valorNuevo }));
    setCambio(true);
    setError(null);
  }

  function alternarSinTarea(marcado) {
    setStMarcada(marcado);
    setCambio(true);
    setError(null);
  }

  async function confirmar() {
    setOcupado(true);
    setError(null);
    try {
      if (stMarcada !== esST && !stMarcada) await marcarSinTarea({ grupoId: clase.grupoId, materia: clase.materia, docenteId: clase.docenteId, criterio: criterio.nombre, numero, sinTarea: false });
      if (stMarcada) {
        await marcarSinTarea({ grupoId: clase.grupoId, materia: clase.materia, docenteId: clase.docenteId, criterio: criterio.nombre, numero, sinTarea: true });
        setEdicionPlanTrabajo(null);
        return;
      }
      if (marcados.length > 0) await registrarEntregas({
        grupoId: clase.grupoId,
        materia: clase.materia,
        docenteId: clase.docenteId,
        criterio: criterio.nombre,
        numero,
        registros: marcados.map((e) => ({ estudianteId: e.id, estatus: estatus[e.id], ...(examen && estatus[e.id] === 'entregada' ? { aciertos: Number(aciertos[e.id]) } : {}) })),
      });
      setEdicionPlanTrabajo(null);
    } catch (e) {
      setError(e?.mensaje ?? 'No se pudo guardar el registro.');
      setOcupado(false);
    }
  }

  return (
    <MarcoFormulario
      error={error ?? (faltanAciertos ? `Escribe los aciertos (0 a ${criterio.cantidad}) de quienes presentaron.` : null)}
      textoConfirmar="Guardar"
      puedeConfirmar={cambio && !ocupado && (stMarcada ? !esST : (esST && marcados.length === 0) || (marcados.length > 0 && !errorFecha && !faltanAciertos && !fueraDeSemana))}
      onCancelar={() => setEdicionPlanTrabajo(null)}
      onConfirmar={confirmar}
    >
      <div className="widget-captura-entregas-datos">
        {examen
          ? `Examen · ${criterio.cantidad} preguntas · vale ${criterio.porcentaje} % (${formatoPuntos(valor)} por acierto)`
          : (stMarcada ? `${criterio.nombre} ${numero} de ${criterio.cantidad} · sin tarea` : `${criterio.nombre} ${numero} de ${criterio.cantidad} · vale ${formatoPuntos(valor)} pts${criterio.justificable ? ` (justificada ${formatoPuntos(valor / 2)})` : ''}`)}
      </div>
      {vencida && (
        <p className="widget-captura-entregas-vencida">
          {esTI
            ? `El plazo terminó el ${fechaCorta(vence)}. Como Administrador TI puedes registrar; quedará el rastro en la hoja.`
            : (criterio.justificable ? `El plazo terminó el ${fechaCorta(vence)}: quien no entregó quedó en Sin entrega. Solo puedes justificarlo.` : `El plazo terminó el ${fechaCorta(vence)}: quien no entregó quedó en Sin entrega y ya no se modifica.`)}
        </p>
      )}
      {!examen && !vencida && (
        <div className="widget-captura-entregas-st">
          <Checkbox
            checked={stMarcada}
            label="ST · sin tarea"
            disabled={ocupado || (!esST && (previos.length > 0 || activas <= 1))}
            onChange={alternarSinTarea}
          />
          {!esST && previos.length > 0 && <span>Ya tiene entregas registradas.</span>}
          {!esST && previos.length === 0 && activas <= 1 && <span>{`«${criterio.nombre}» debe conservar al menos una tarea.`}</span>}
        </div>
      )}
      {stMarcada ? <p className="widget-captura-entregas-aviso">{esST ? 'Esta tarea no se dejó en el grupo: no se registran entregas. Quita la marca para registrar.' : 'Guarda para marcar esta tarea como sin tarea.'}</p> : (<>
      {!examen && plazo?.abre && (
        <p className="widget-captura-entregas-plazo">
          <i className="ri-calendar-event-line" aria-hidden="true" />
          {criterio.entregaProgramada
            ? `Semana ${plazo.semana} · se deja el ${fechaCorta(plazo.abre)} y se recibe hasta el ${fechaCorta(plazo.cierra)}`
            : `Semana ${plazo.semana} · se registra del ${fechaCorta(plazo.abre)} al ${fechaCorta(plazo.cierra)}`}
        </p>
      )}
      {errorFecha && <p className="widget-captura-entregas-vencida">{errorFecha}</p>}
      {!bloqueada && <div className="widget-captura-entregas-rapido">
        <BotonS
          variant="claro"
          onClick={() => {
            setEstatus((x) => Object.fromEntries(Object.entries(x).map(([id, v]) => [id, v ?? (examen ? ESTATUS_SIN_ENTREGA : 'entregada')])));
            setCambio(true);
          }}
        >
          {examen ? 'Pendientes como no presentados' : 'Pendientes como entregadas'}
        </BotonS>
      </div>}
      <div className="widget-captura-entregas-filas">
        {alumnos.map((e) => {
          const id = estatus[e.id] ?? (vencida ? ESTATUS_SIN_ENTREGA : null);
          const actual = ESTATUS_ENTREGA.find((x) => x.id === id);
          const editableFila = soloReprogramados ? previoDe(e.id) === ESTATUS_REPROGRAMAR : (!bloqueada || puedeJustificar(e.id));
          const texto = examen && actual ? ({ entregada: 'Presentó', [ESTATUS_REPROGRAMAR]: 'Reprogramar' }[actual.id] ?? 'No presentó') : (actual?.nombre ?? 'Sin registrar');
          return (
            <div key={e.id} className="widget-captura-entregas-fila">
              <span className="widget-captura-entregas-alumno">{nombreCompleto(e)}</span>
              {examen && estatus[e.id] === 'entregada' && (
                <div className="widget-captura-entregas-aciertos">
                  <CampoTexto
                    value={aciertos[e.id]}
                    enfocar={enfocado === e.id}
                    placeholder={`/${criterio.cantidad}`}
                    ariaLabel={`Aciertos de ${nombreCompleto(e)}`}
                    onChange={(v) => { setAciertos((x) => ({ ...x, [e.id]: v.replace(/\D/g, '').slice(0, 3) })); setCambio(true); }}
                  />
                </div>
              )}
              <span className="widget-captura-entregas-puntos">{actual && puntosDe(e.id, actual.factor) !== null ? `${formatoPuntos(puntosDe(e.id, actual.factor))} pts` : ''}</span>
              <BadgeDinamico
                tono={tonoEstatus(id)}
                texto={texto}
                onClick={editableFila ? () => marcar(e.id, bloqueada ? (id === ESTATUS_JUSTIFICADA ? ESTATUS_SIN_ENTREGA : ESTATUS_JUSTIFICADA) : orden[(orden.indexOf(estatus[e.id]) + 1) % orden.length]) : undefined}
              />
            </div>
          );
        })}
      </div>
      </>)}
    </MarcoFormulario>
  );
}

export default function CapturaEntregas() {
  const { PLAN_TRABAJO } = useRegistros();
  const { edicionPlanTrabajo } = useUI();
  if (edicionPlanTrabajo?.tipo !== 'captura') return null;
  const clase = PLAN_TRABAJO.clases.find((c) => c.id === edicionPlanTrabajo.claseId);
  const criterio = clase && criteriosEfectivos(PLAN_TRABAJO.criterios, clase.docenteId, clase.materia).find((c) => c.nombre === edicionPlanTrabajo.criterio);
  if (!clase || !criterio) return null;
  return <Captura key={`${clase.id}:${criterio.nombre}:${edicionPlanTrabajo.numero}`} clase={clase} criterio={criterio} numero={edicionPlanTrabajo.numero} />;
}
