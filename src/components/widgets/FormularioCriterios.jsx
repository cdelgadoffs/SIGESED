import { useState } from 'react';
import CampoFormulario from '../base/CampoFormulario.jsx';
import CampoTexto from '../base/CampoTexto.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import BotonIcono from '../base/BotonIcono.jsx';
import BotonS from '../base/BotonS.jsx';
import Checkbox from '../base/Checkbox.jsx';
import Modal from '../base/Modal.jsx';
import MarcoFormulario from './MarcoFormulario.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { esAdministradorTI } from '../../utils/permisos.js';
import { nombreCompleto } from '../../utils/registros.js';
import { puedeImpartir } from '../../utils/inscripciones.js';
import {
  ALCANCE_GLOBAL, CRITERIO_EXAMEN,
   TIPO_EXAMEN, SEMANAS_DE_CLASE, cicloEnCursoDelPlan, criteriosDe, criteriosEfectivos, criteriosValidos, docenteElegido, docentesDelPlan, excepcionesDe, formatoPuntos, sumaPorcentajes, textoPorcentaje, valorCasilla,
} from '../../utils/planTrabajo.js';
import '../../styles/widgets/FormularioCriterios.css';

const FILA_VACIA = { tipo: 'normal', nombre: '', porcentaje: '', cantidad: '1', justificable: true, entregaProgramada: false, semanaInicio: 1 };

function filasIniciales(criterios) {
  const examen = criterios.find((c) => c.tipo === TIPO_EXAMEN);
  const otros = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  return [
    { tipo: TIPO_EXAMEN, nombre: CRITERIO_EXAMEN, porcentaje: examen ? String(examen.porcentaje) : '', cantidad: examen?.cantidad ? String(examen.cantidad) : '' },
    ...(otros.length > 0 ? otros.map((c) => ({ tipo: 'normal', nombre: c.nombre, porcentaje: String(c.porcentaje), cantidad: String(c.cantidad ?? 1), justificable: c.justificable !== false, entregaProgramada: c.entregaProgramada === true, semanaInicio: c.semanaInicio ?? 1 })) : [{ ...FILA_VACIA }]),
  ];
}

const soloDigitos = (v, largo) => v.replace(/\D/g, '').slice(0, largo);

function Formulario({ docenteId, alcanceInicial }) {
  const { PLAN_TRABAJO, MATERIAS, CICLOS, guardarCriterios } = useRegistros();
  const { setEdicionPlanTrabajo } = useUI();
  const { rolesSesion } = useAuth();
  const esTI = esAdministradorTI(rolesSesion);
  const cicloEnCurso = cicloEnCursoDelPlan(CICLOS);
  const [confirmandoTI, setConfirmandoTI] = useState(false);
  const globales = criteriosDe(PLAN_TRABAJO.criterios, docenteId, ALCANCE_GLOBAL);
  const inicial = () => filasIniciales(alcanceInicial ? criteriosDe(PLAN_TRABAJO.criterios, docenteId, alcanceInicial) : globales);
  const [alcance, setAlcance] = useState(alcanceInicial);
  const [filas, setFilas] = useState(inicial);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const usadas = new Set(excepcionesDe(PLAN_TRABAJO.criterios, docenteId));
  const materias = [...new Set(PLAN_TRABAJO.clases.filter((c) => c.docenteId === docenteId).map((c) => c.materia))]
    .filter((id) => !usadas.has(id))
    .map((id) => MATERIAS.find((m) => m.id === id))
    .filter(Boolean);
  const vigentes = criteriosEfectivos(PLAN_TRABAJO.criterios, docenteId, alcanceInicial ?? ALCANCE_GLOBAL);
  const inicioPrevio = (nombre) => vigentes.find((c) => c.nombre === nombre.trim())?.semanaInicio ?? 1;
  const cambiaInicio = filas.some((f) => f.tipo !== TIPO_EXAMEN && f.semanaInicio !== inicioPrevio(f.nombre));
  const inicioFijo = !!cicloEnCurso && !esTI;
  const suma = sumaPorcentajes(filas);
  const validos = criteriosValidos(filas);

  function cambiarFila(i, cambios) {
    setFilas((f) => f.map((fila, j) => (j === i ? { ...fila, ...cambios } : fila)));
    setError(null);
  }

  function intentar() {
    if (esTI && cicloEnCurso && cambiaInicio) setConfirmandoTI(true);
    else confirmar();
  }

  async function confirmar() {
    setConfirmandoTI(false);
    setOcupado(true);
    setError(null);
    try {
      await guardarCriterios(docenteId, alcance, filas.map((f) => (f.tipo === TIPO_EXAMEN
        ? { tipo: TIPO_EXAMEN, porcentaje: Number(f.porcentaje), cantidad: Number(f.cantidad) }
        : { tipo: 'normal', nombre: f.nombre, porcentaje: Number(f.porcentaje), cantidad: Number(f.cantidad), justificable: f.justificable, entregaProgramada: f.entregaProgramada, semanaInicio: f.semanaInicio })));
      setEdicionPlanTrabajo(null);
      setOcupado(false);
    } catch (e) {
      setError(e?.mensaje ?? 'No se pudieron guardar los criterios.');
      setOcupado(false);
    }
  }

  function cancelar() {
    setFilas(inicial());
    setError(null);
    setEdicionPlanTrabajo(null);
  }

  let aviso = `Suman ${formatoPuntos(suma)} %`;
  if (suma < 100) aviso += ` · faltan ${formatoPuntos(100 - suma)} %`;
  if (suma > 100) aviso += ` · sobran ${formatoPuntos(suma - 100)} %`;

  return (
    <MarcoFormulario
      error={error}
      textoConfirmar="Guardar"
      puedeConfirmar={validos && !!alcance && !ocupado && !(inicioFijo && cambiaInicio)}
      onCancelar={cancelar}
      onConfirmar={intentar}
    >
      {alcanceInicial === null && (
        <CampoFormulario etiqueta="Materia de la excepción" requerido>
          {materias.length > 0 ? (
            <ListaExpandible
              valorActual={alcance}
              etiquetaActual={alcance ? MATERIAS.find((m) => m.id === alcance)?.nombre : 'Elige la materia…'}
              opciones={materias.map((m) => ({ id: m.id, label: `${m.clave} · ${m.nombre}` }))}
              onSeleccionar={setAlcance}
            />
          ) : <p className="widget-formulario-criterios-nota">Todas las materias del docente en este ciclo ya tienen excepción.</p>}
        </CampoFormulario>
      )}
      <CampoFormulario etiqueta="Criterios de evaluación" requerido>
        <div className="widget-formulario-criterios-filas">
          {filas.map((f, i) => {
            const examen = f.tipo === TIPO_EXAMEN;
            const valor = valorCasilla(f);
            return (
              <div key={i} className={'widget-formulario-criterios-tarjeta' + (examen ? ' widget-formulario-criterios-examen' : '')}>
                <div className="widget-formulario-criterios-cabeza">
                  <CampoTexto value={f.nombre} disabled={examen} placeholder="Nombre del criterio (ej. Tareas)" ariaLabel={`Criterio ${i + 1}`} onChange={(v) => cambiarFila(i, { nombre: v })} />
                  {examen
                    ? <span className="widget-formulario-criterios-candado" title="El examen es fijo"><i className="ri-lock-line" /></span>
                    : <BotonIcono icono="ri-close-line" ariaLabel="Quitar criterio" disabled={filas.length <= 2} onClick={() => setFilas((x) => x.filter((_, j) => j !== i))} />}
                </div>
                <div className="widget-formulario-criterios-datos">
                  <label className="widget-formulario-criterios-dato">
                    <span>Porcentaje</span>
                    <div className="widget-formulario-criterios-unidad">
                      <CampoTexto value={f.porcentaje} placeholder="0" ariaLabel={`Porcentaje de ${f.nombre || `criterio ${i + 1}`}`} onChange={(v) => cambiarFila(i, { porcentaje: textoPorcentaje(v) })} />
                      <em>%</em>
                    </div>
                  </label>
                  <label className="widget-formulario-criterios-dato">
                    <span>{examen ? 'Preguntas' : 'Registros'}</span>
                    <CampoTexto
                      value={f.cantidad}
                      placeholder="0"
                      ariaLabel={examen ? 'Número de preguntas del examen' : `Cantidad de registros de ${f.nombre || `criterio ${i + 1}`}`}
                      onChange={(v) => cambiarFila(i, { cantidad: soloDigitos(v, examen ? 3 : 2) })}
                    />
                  </label>
                  <div className="widget-formulario-criterios-dato">
                    <span>{examen ? 'Por acierto' : 'Vale c/u'}</span>
                    <strong className="widget-formulario-criterios-valor">{valor ? `${formatoPuntos(valor)} pts` : '—'}</strong>
                  </div>
                </div>
                {examen
                  ? <p className="widget-formulario-criterios-pista">Se captura con los aciertos de cada alumno en la semana de exámenes.</p>
                  : (
                    <div className="widget-formulario-criterios-opciones">
                      <Checkbox checked={f.justificable} label="Se puede justificar (vale 50 %)" onChange={(v) => cambiarFila(i, { justificable: v })} />
                      <Checkbox checked={f.entregaProgramada} label="Entrega programada (se recibe hasta 7 días después)" onChange={(v) => cambiarFila(i, { entregaProgramada: v })} />
                      <div className="widget-formulario-criterios-inicio">
                        <span>Cuenta desde la</span>
                        {inicioFijo ? (
                          <strong title={`El ciclo ${cicloEnCurso.id} ya se inició: solo se define mientras se configura el ciclo.`}>{`Semana ${f.semanaInicio}`}</strong>
                        ) : (
                          <ListaExpandible
                            valorActual={f.semanaInicio}
                            etiquetaActual={`Semana ${f.semanaInicio}`}
                            opciones={Array.from({ length: SEMANAS_DE_CLASE }, (_, k) => ({ id: k + 1, label: `Semana ${k + 1}` }))}
                            onSeleccionar={(v) => cambiarFila(i, { semanaInicio: v })}
                          />
                        )}
                        {Number(f.cantidad) > SEMANAS_DE_CLASE - f.semanaInicio + 1 && (
                          <em>{`${f.cantidad} registros en ${SEMANAS_DE_CLASE - f.semanaInicio + 1} semanas: varios por semana`}</em>
                        )}
                      </div>
                    </div>
                  )}
              </div>
            );
          })}
        </div>
        <div className="widget-formulario-criterios-pie">
          <BotonS variant="claro" onClick={() => setFilas((x) => [...x, { ...FILA_VACIA }])}>Agregar criterio</BotonS>
          <span className={suma === 100 ? 'widget-formulario-criterios-suma-ok' : 'widget-formulario-criterios-suma'}>{aviso}</span>
        </div>
        {inicioFijo && <p className="widget-formulario-criterios-nota">{`La semana de inicio queda fija mientras el ciclo ${cicloEnCurso.id} está en curso.`}</p>}
      </CampoFormulario>
      <Modal
        abierto={confirmandoTI}
        titulo="Cambiar la semana de inicio"
        onCerrar={() => setConfirmandoTI(false)}
        acciones={<><BotonS variant="claro" onClick={() => setConfirmandoTI(false)}>Cancelar</BotonS><BotonS onClick={confirmar}>Guardar de todos modos</BotonS></>}
      >
        <p>{`El ciclo ${cicloEnCurso?.id ?? ''} ya se inició. Cambiar la semana de inicio reacomoda los registros que no se han reprogramado, incluso los que ya se abrieron o capturaron, y queda registrado que lo hizo el Administrador TI.`}</p>
      </Modal>
    </MarcoFormulario>
  );
}

export default function FormularioCriterios() {
  const { PERSONAL, PLAN_TRABAJO } = useRegistros();
  const { edicionPlanTrabajo, docentePlanTrabajoId } = useUI();
  const docenteId = docenteElegido(docentesDelPlan(PERSONAL, puedeImpartir, nombreCompleto), docentePlanTrabajoId);
  if (!docenteId) return null;
  const alcance = edicionPlanTrabajo?.tipo === 'criterios' ? edicionPlanTrabajo.alcance : ALCANCE_GLOBAL;
  const version = PLAN_TRABAJO.criterios.find((f) => f.docenteId === docenteId && f.alcance === alcance)?.version ?? 0;
  return <Formulario key={`${docenteId}:${alcance}:${version}`} docenteId={docenteId} alcanceInicial={alcance} />;
}
