import { useState } from 'react';
import Modal from '../base/Modal.jsx';
import BotonS from '../base/BotonS.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto, ordenarPorTexto } from '../../utils/registros.js';
import { fechaCorta, hoyLocal } from '../../utils/fechas.js';
import { esAdministradorTI } from '../../utils/permisos.js';
import { SUGERIDA_NP, TIPO_EXAMEN, dentroDeSemana, semanaDeExamenes, criteriosEfectivos, formatoPuntos, registrosDeClase, sugeridaDe, textoSugerida, valorCasilla } from '../../utils/planTrabajo.js';
import '../../styles/widgets/ClasePlanTrabajo.css';

function porcentaje(parte) {
  if (!parte || parte.posible === 0) return null;
  return Math.round((parte.obtenido / parte.posible) * 100);
}

export default function ClasePlanTrabajo() {
  const { PLAN_TRABAJO, ESTUDIANTES, GRUPOS, MATERIAS, PERSONAL, CICLOS, SEMANAS_CICLO } = useRegistros();
  const { puede, cuentaActiva, rolesSesion } = useAuth();
  const { registroSeleccionadoId, setEdicionPlanTrabajo, edicionPlanTrabajo } = useUI();
  const [avisoTI, setAvisoTI] = useState(null);
  const clase = PLAN_TRABAJO.clases.find((c) => c.id === registroSeleccionadoId);
  if (!clase) return <p className="widget-clase-plan-mensaje widget-clase-plan">La materia ya no está disponible en este ciclo.</p>;

  const materia = MATERIAS.find((m) => m.id === clase.materia);
  const grupo = GRUPOS.find((g) => g.id === clase.grupoId);
  const docente = PERSONAL.find((p) => p.id === clase.docenteId);
  const ciclo = CICLOS.find((c) => c.id === PLAN_TRABAJO.cicloId);
  const criterios = criteriosEfectivos(PLAN_TRABAJO.criterios, clase.docenteId, clase.materia);
  const normales = criterios.filter((c) => c.tipo !== TIPO_EXAMEN);
  const registros = registrosDeClase(PLAN_TRABAJO.registros, clase);
  const alumnos = ordenarPorTexto(ESTUDIANTES.filter((e) => clase.alumnos.includes(e.id)), nombreCompleto);
  const editable = (puede('planTrabajo', 'editar') || (puede('planTrabajo', 'propio') && clase.docenteId === cuentaActiva?.usuario))
    && ciclo?.iniciado && !ciclo?.cerrado;
  const enCaptura = edicionPlanTrabajo?.tipo === 'captura' && edicionPlanTrabajo.claseId === clase.id ? edicionPlanTrabajo : null;
  const semanaExamenes = semanaDeExamenes(ciclo, SEMANAS_CICLO);
  const esTI = esAdministradorTI(rolesSesion);
  const tiempoDeExamen = dentroDeSemana(semanaExamenes, hoyLocal());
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
                        title={tiempoDeExamen || esTI ? 'Capturar los aciertos del examen' : 'Se habilita en la semana de exámenes'}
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
                    <span className="widget-clase-plan-criterio-porcentaje">{`${c.porcentaje} %`}</span>
                  </div>
                  <p>{`${c.cantidad} registros de ${formatoPuntos(valorCasilla(c))} pts`}</p>
                  <div className="widget-clase-plan-casillas">
                    {Array.from({ length: c.cantidad }, (_, i) => i + 1).map((numero) => {
                      const deCasilla = registros.filter((r) => r.criterio === c.nombre && r.numero === numero);
                      const entregaron = deCasilla.filter((r) => r.estatus === 'entregada').length;
                      const activa = enCaptura?.criterio === c.nombre && enCaptura?.numero === numero;
                      return (
                        <button
                          key={numero}
                          type="button"
                          className={'widget-clase-plan-casilla' + (deCasilla.length > 0 ? ' widget-clase-plan-casilla-aplicada' : '') + (activa ? ' widget-clase-plan-casilla-activa' : '')}
                          disabled={!editable}
                          title={deCasilla.length > 0 ? `${c.nombre} ${numero} · ${fechaCorta(deCasilla[0].fecha)} · ${entregaron} de ${alumnos.length} entregaron` : `${c.nombre} ${numero} · sin registrar`}
                          onClick={() => setEdicionPlanTrabajo({ tipo: 'captura', claseId: clase.id, criterio: c.nombre, numero })}
                        >
                          <span className="widget-clase-plan-casilla-numero">{numero}</span>
                          <span className="widget-clase-plan-casilla-avance">{deCasilla.length > 0 ? `${entregaron}/${alumnos.length}` : '—'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="widget-clase-plan-titulo">Avance por alumno</p>
          <div className="widget-clase-plan-tabla-wrap">
            <table className="widget-clase-plan-tabla">
              <thead>
                <tr>
                  <th className="widget-clase-plan-alumno">Alumno</th>
                  {normales.map((c) => <th key={c.nombre}>{`${c.nombre} (${c.porcentaje} %)`}</th>)}
                  {criterios.filter((c) => c.tipo === TIPO_EXAMEN).map((c) => <th key={c.nombre}>{`Examen (${c.porcentaje} %)`}</th>)}
                  <th className="widget-clase-plan-sugerida">Sugerida</th>
                </tr>
              </thead>
              <tbody>
                {alumnos.map((e) => {
                  const sugerida = sugeridaDe(PLAN_TRABAJO.sugeridas, e.id, clase.materia);
                  const reprobada = sugerida?.sugerida === SUGERIDA_NP || (typeof sugerida?.sugerida === 'number' && sugerida.sugerida < 7);
                  return (
                    <tr key={e.id}>
                      <td className="widget-clase-plan-alumno">{nombreCompleto(e)}</td>
                      {normales.map((c) => {
                        const pct = porcentaje(sugerida?.porCriterio?.find((p) => p.criterio === c.nombre));
                        return <td key={c.nombre} className={pct !== null && pct < 70 ? 'widget-clase-plan-bajo' : undefined}>{pct === null ? '—' : `${pct} %`}</td>;
                      })}
                      {criterios.filter((c) => c.tipo === TIPO_EXAMEN).map((c) => {
                        const pct = porcentaje(sugerida?.porCriterio?.find((p) => p.criterio === c.nombre));
                        return <td key={c.nombre} className={pct === null ? 'widget-clase-plan-pendiente' : (pct < 70 ? 'widget-clase-plan-bajo' : undefined)}>{pct === null ? '—' : `${pct} %`}</td>;
                      })}
                      <td
                        className={'widget-clase-plan-sugerida' + (reprobada ? ' widget-clase-plan-reprobada' : '')}
                        title={typeof sugerida?.exacta === 'number' ? `Exacta: ${sugerida.exacta}${sugerida.completa ? '' : ' · con los registros aplicados hasta hoy'}` : undefined}
                      >
                        {textoSugerida(sugerida?.sugerida)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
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
