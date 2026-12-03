import { useState } from 'react';
import CampoFormulario from '../base/CampoFormulario.jsx';
import CampoTexto from '../base/CampoTexto.jsx';
import BadgeDinamico from '../base/BadgeDinamico.jsx';
import BotonS from '../base/BotonS.jsx';
import MarcoFormulario from './MarcoFormulario.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto, ordenarPorTexto } from '../../utils/registros.js';
import { hoyLocal } from '../../utils/fechas.js';
import { TIPO_EXAMEN, criteriosEfectivos, dentroDeSemana, formatoPuntos, registrosDeClase, semanaDeExamenes, tonoEstatus, valorCasilla } from '../../utils/planTrabajo.js';
import { esAdministradorTI } from '../../utils/permisos.js';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/widgets/CapturaEntregas.css';

function Captura({ clase, criterio, numero }) {
  const { PLAN_TRABAJO, ESTUDIANTES, ESTATUS_ENTREGA, CICLOS, SEMANAS_CICLO, registrarEntregas } = useRegistros();
  const { rolesSesion } = useAuth();
  const examen = criterio.tipo === TIPO_EXAMEN;
  const { setEdicionPlanTrabajo } = useUI();
  const alumnos = ordenarPorTexto(ESTUDIANTES.filter((e) => clase.alumnos.includes(e.id)), nombreCompleto);
  const previos = registrosDeClase(PLAN_TRABAJO.registros, clase).filter((r) => r.criterio === criterio.nombre && r.numero === numero);
  const ciclo = CICLOS.find((c) => c.id === PLAN_TRABAJO.cicloId);
  const [fecha, setFecha] = useState(previos[0]?.fecha ?? hoyLocal());
  const [estatus, setEstatus] = useState(() => Object.fromEntries(alumnos.map((e) => [e.id, previos.find((r) => r.estudianteId === e.id)?.estatus ?? null])));
  const [aciertos, setAciertos] = useState(() => Object.fromEntries(alumnos.map((e) => {
    const previo = previos.find((r) => r.estudianteId === e.id)?.aciertos;
    return [e.id, previo === null || previo === undefined ? '' : String(previo)];
  })));
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [cambio, setCambio] = useState(false);
  const orden = ESTATUS_ENTREGA.map((e) => e.id);
  const valor = valorCasilla(criterio);
  const marcados = alumnos.filter((e) => estatus[e.id]);
  const hoy = hoyLocal();
  let errorFecha = null;
  if (!fecha) errorFecha = 'Elige la fecha.';
  else if (fecha > hoy) errorFecha = 'No puede ser una fecha futura.';
  else if (ciclo?.fechaInicio && (fecha < ciclo.fechaInicio || fecha > ciclo.fechaFin)) errorFecha = `Debe estar dentro del ciclo ${ciclo.id}.`;
  else if (examen && !esAdministradorTI(rolesSesion) && !dentroDeSemana(semanaDeExamenes(ciclo, SEMANAS_CICLO), fecha)) errorFecha = 'Debe estar en la semana de exámenes.';
  const aciertosValidos = (id) => /^\d+$/.test(aciertos[id]) && Number(aciertos[id]) <= criterio.cantidad;
  const faltanAciertos = examen && marcados.some((e) => estatus[e.id] === 'entregada' && !aciertosValidos(e.id));
  const puntosDe = (id, factor) => (examen && factor === 1 ? (aciertosValidos(id) ? (Number(aciertos[id]) / criterio.cantidad) * criterio.porcentaje : null) : (examen ? criterio.porcentaje : valor) * factor);

  function marcar(id, valorNuevo) {
    setEstatus((x) => ({ ...x, [id]: valorNuevo }));
    setCambio(true);
    setError(null);
  }

  async function confirmar() {
    setOcupado(true);
    setError(null);
    try {
      await registrarEntregas({
        grupoId: clase.grupoId,
        materia: clase.materia,
        docenteId: clase.docenteId,
        criterio: criterio.nombre,
        numero,
        fecha,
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
      puedeConfirmar={cambio && marcados.length > 0 && !errorFecha && !faltanAciertos && !ocupado}
      onCancelar={() => setEdicionPlanTrabajo(null)}
      onConfirmar={confirmar}
    >
      <div className="widget-captura-entregas-datos">
        {examen
          ? `Examen · ${criterio.cantidad} preguntas · vale ${criterio.porcentaje} % (${formatoPuntos(valor)} por acierto; justificado, la mitad)`
          : `${criterio.nombre} ${numero} de ${criterio.cantidad} · vale ${formatoPuntos(valor)} pts (justificada ${formatoPuntos(valor / 2)})`}
      </div>
      <CampoFormulario etiqueta="Fecha" requerido medio error={errorFecha}>
        <CampoTexto tipo="date" value={fecha} onChange={(v) => { setFecha(v); setCambio(true); }} />
      </CampoFormulario>
      <div className="widget-captura-entregas-rapido">
        <span>{examen ? 'Entregada = presentó (escribe sus aciertos) → Justificada → Sin entrega (no presentó).' : 'Un clic cambia el estatus: Entregada → Justificada → Sin entrega.'}</span>
        <BotonS
          variant="claro"
          onClick={() => {
            setEstatus((x) => Object.fromEntries(Object.entries(x).map(([id, v]) => [id, v ?? 'entregada'])));
            setCambio(true);
          }}
        >
          Pendientes como entregadas
        </BotonS>
      </div>
      <div className="widget-captura-entregas-filas">
        {alumnos.map((e) => {
          const actual = ESTATUS_ENTREGA.find((x) => x.id === estatus[e.id]);
          return (
            <div key={e.id} className="widget-captura-entregas-fila">
              <span className="widget-captura-entregas-alumno">{nombreCompleto(e)}</span>
              {examen && estatus[e.id] === 'entregada' && (
                <div className="widget-captura-entregas-aciertos">
                  <CampoTexto
                    value={aciertos[e.id]}
                    placeholder={`/${criterio.cantidad}`}
                    ariaLabel={`Aciertos de ${nombreCompleto(e)}`}
                    onChange={(v) => { setAciertos((x) => ({ ...x, [e.id]: v.replace(/\D/g, '').slice(0, 3) })); setCambio(true); }}
                  />
                </div>
              )}
              <span className="widget-captura-entregas-puntos">{actual && puntosDe(e.id, actual.factor) !== null ? `${formatoPuntos(puntosDe(e.id, actual.factor))} pts` : ''}</span>
              <BadgeDinamico
                tono={tonoEstatus(estatus[e.id])}
                texto={actual?.nombre ?? 'Sin registrar'}
                onClick={() => marcar(e.id, orden[(orden.indexOf(estatus[e.id]) + 1) % orden.length])}
              />
            </div>
          );
        })}
      </div>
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
