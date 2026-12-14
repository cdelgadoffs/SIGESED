import { useState } from 'react';
import CampoFormulario from '../base/CampoFormulario.jsx';
import CampoTexto from '../base/CampoTexto.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import BotonIcono from '../base/BotonIcono.jsx';
import BotonS from '../base/BotonS.jsx';
import Checkbox from '../base/Checkbox.jsx';
import MarcoFormulario from './MarcoFormulario.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto } from '../../utils/registros.js';
import { puedeImpartir } from '../../utils/inscripciones.js';
import {
  ALCANCE_GLOBAL, CRITERIO_EXAMEN,
   TIPO_EXAMEN, criteriosDe, criteriosValidos, docenteElegido, docentesDelPlan, excepcionesDe, formatoPuntos, sumaPorcentajes, textoPorcentaje, valorCasilla,
} from '../../utils/planTrabajo.js';
import '../../styles/widgets/FormularioCriterios.css';

const FILA_VACIA = { tipo: 'normal', nombre: '', porcentaje: '', cantidad: '1', justificable: true, entregaProgramada: false };

function filasIniciales(criterios) {
  const examen = criterios.find((c) => c.tipo === TIPO_EXAMEN);
  const otros = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  return [
    { tipo: TIPO_EXAMEN, nombre: CRITERIO_EXAMEN, porcentaje: examen ? String(examen.porcentaje) : '', cantidad: examen?.cantidad ? String(examen.cantidad) : '' },
    ...(otros.length > 0 ? otros.map((c) => ({ tipo: 'normal', nombre: c.nombre, porcentaje: String(c.porcentaje), cantidad: String(c.cantidad ?? 1), justificable: c.justificable !== false, entregaProgramada: c.entregaProgramada === true })) : [{ ...FILA_VACIA }]),
  ];
}

const soloDigitos = (v, largo) => v.replace(/\D/g, '').slice(0, largo);

function Formulario({ docenteId, alcanceInicial }) {
  const { PLAN_TRABAJO, MATERIAS, guardarCriterios } = useRegistros();
  const { setEdicionPlanTrabajo } = useUI();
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
  const suma = sumaPorcentajes(filas);
  const validos = criteriosValidos(filas);

  function cambiarFila(i, cambios) {
    setFilas((f) => f.map((fila, j) => (j === i ? { ...fila, ...cambios } : fila)));
    setError(null);
  }

  async function confirmar() {
    setOcupado(true);
    setError(null);
    try {
      await guardarCriterios(docenteId, alcance, filas.map((f) => (f.tipo === TIPO_EXAMEN
        ? { tipo: TIPO_EXAMEN, porcentaje: Number(f.porcentaje), cantidad: Number(f.cantidad) }
        : { tipo: 'normal', nombre: f.nombre, porcentaje: Number(f.porcentaje), cantidad: Number(f.cantidad), justificable: f.justificable, entregaProgramada: f.entregaProgramada })));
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
      puedeConfirmar={validos && !!alcance && !ocupado}
      onCancelar={cancelar}
      onConfirmar={confirmar}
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
      </CampoFormulario>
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
