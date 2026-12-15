import Card from '../base/Card.jsx';
import BotonAgregar from '../base/BotonAgregar.jsx';
import BotonIcono from '../base/BotonIcono.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import OpcionesRegistro from './OpcionesRegistro.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto } from '../../utils/registros.js';
import { puedeImpartir } from '../../utils/inscripciones.js';
import { ALCANCE_GLOBAL, TIPO_EXAMEN, docenteElegido, docentesDelPlan, criteriosDe, excepcionesDe, formatoPuntos, valorCasilla } from '../../utils/planTrabajo.js';
import '../../styles/widgets/CriteriosDocente.css';

function ListaCriterios({ criterios }) {
  return (
    <ul className="widget-criterios-docente-lista">
      {criterios.map((c) => (
        <li key={c.nombre}>
          <span className="widget-criterios-docente-nombre">{c.nombre}</span>
          <span className="widget-criterios-docente-detalle">
            {c.tipo === TIPO_EXAMEN
              ? (c.cantidad ? `${c.cantidad} preguntas × ${formatoPuntos(valorCasilla(c))} pts · semana de exámenes` : 'Falta el número de preguntas')
              : `${c.cantidad} registros × ${formatoPuntos(valorCasilla(c))} pts${c.justificable ? ' · justificable' : ' · sin justificación'}${c.entregaProgramada ? ' · entrega programada' : ''}${(c.semanaInicio ?? 1) > 1 ? ` · desde Sem ${c.semanaInicio}` : ''}`}
          </span>
          <span className="widget-criterios-docente-barra"><span style={{ width: `${c.porcentaje}%` }} /></span>
          <span className="widget-criterios-docente-porcentaje">{`${c.porcentaje} %`}</span>
        </li>
      ))}
    </ul>
  );
}

export default function CriteriosDocente() {
  const { PLAN_TRABAJO, PERSONAL, MATERIAS, eliminarExcepcionCriterios } = useRegistros();
  const { docentePlanTrabajoId, setDocentePlanTrabajoId, setEdicionPlanTrabajo, edicionPlanTrabajo } = useUI();
  const docentes = docentesDelPlan(PERSONAL, puedeImpartir, nombreCompleto);
  const docenteId = docenteElegido(docentes, docentePlanTrabajoId);
  const persona = PERSONAL.find((p) => p.id === docenteId);
  const globales = criteriosDe(PLAN_TRABAJO.criterios, docenteId, ALCANCE_GLOBAL);
  const excepciones = excepcionesDe(PLAN_TRABAJO.criterios, docenteId);
  const enEdicion = edicionPlanTrabajo?.tipo === 'criterios' ? edicionPlanTrabajo.alcance : undefined;
  const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre ?? id;
  const editar = (alcance) => setEdicionPlanTrabajo({ tipo: 'criterios', alcance });
  const claseCard = (alcance) => (enEdicion === alcance ? 'widget-criterios-docente-editando' : undefined);

  if (docentes.length === 0) return <p className="widget-criterios-docente-mensaje widget-criterios-docente">Aún no hay docentes activos con rol Docente.</p>;

  return (
    <div className="widget-criterios-docente">
      <div className="widget-criterios-docente-cabecera">
        <div>
          <h2>Criterios de evaluación</h2>
        </div>
        <div className="widget-criterios-docente-selector">
          <ListaExpandible
            valorActual={docenteId}
            etiquetaActual={nombreCompleto(persona ?? {})}
            opciones={docentes.map((p) => ({ id: p.id, label: nombreCompleto(p) }))}
            onSeleccionar={(id) => {
              setDocentePlanTrabajoId(id);
              setEdicionPlanTrabajo(null);
            }}
          />
        </div>
      </div>
      <div className={claseCard(ALCANCE_GLOBAL)}>
        <Card>
          <div className="widget-criterios-docente-encabezado">
            <span>Criterios globales</span>
            {enEdicion !== ALCANCE_GLOBAL && <BotonIcono icono="ri-pencil-line" ariaLabel="Editar criterios globales" onClick={() => editar(ALCANCE_GLOBAL)} />}
          </div>
          {globales.length > 0
            ? <ListaCriterios criterios={globales} />
            : <p className="widget-criterios-docente-vacio">{`${nombreCompleto(persona)} aún no tiene criterios: defínelos con el lápiz o con «+» en Criterios de evaluación.`}</p>}
        </Card>
      </div>
      <div className="widget-criterios-docente-seccion">
        <span>{`Excepciones por materia (${excepciones.length})`}</span>
        {globales.length > 0 && <BotonAgregar etiqueta="Agregar excepción" onClick={() => setEdicionPlanTrabajo({ tipo: 'criterios', alcance: null })}>+</BotonAgregar>}
      </div>
      {excepciones.length === 0 && <p className="widget-criterios-docente-mensaje">Sin excepciones: todas sus materias usan los criterios globales.</p>}
      {excepciones.map((materia) => (
        <div key={materia} className={claseCard(materia)}>
          <Card>
            <div className="widget-criterios-docente-encabezado">
              <span>{nombreMateria(materia)}</span>
              <OpcionesRegistro
                descripcion={`la excepción de ${nombreMateria(materia)} (la materia volverá a los criterios globales)`}
                onEditar={() => editar(materia)}
                onEliminar={async () => {
                  await eliminarExcepcionCriterios(docenteId, materia);
                  if (enEdicion === materia) setEdicionPlanTrabajo(null);
                }}
              />
            </div>
            <ListaCriterios criterios={criteriosDe(PLAN_TRABAJO.criterios, docenteId, materia)} />
          </Card>
        </div>
      ))}
    </div>
  );
}
