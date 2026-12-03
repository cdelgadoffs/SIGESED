import { useState } from 'react';
import Checkbox from '../base/Checkbox.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { nombreCompleto } from '../../utils/registros.js';
import { fechaCorta } from '../../utils/fechas.js';
import { textoSugerida } from '../../utils/planTrabajo.js';
import '../../styles/widgets/BitacoraCalificaciones.css';

const TODOS = 'todos';
const DIFERENCIA_GRANDE = 2;

export default function BitacoraCalificaciones() {
  const { PLAN_TRABAJO, PERSONAL, ESTUDIANTES, GRUPOS, MATERIAS } = useRegistros();
  const [docente, setDocente] = useState(TODOS);
  const [soloDiferencias, setSoloDiferencias] = useState(true);
  const persona = (id) => nombreCompleto(PERSONAL.find((p) => p.id === id) ?? {});
  const filas = (PLAN_TRABAJO.bitacora ?? []).map((f) => ({
    ...f,
    docente: persona(f.docenteId),
    alumno: nombreCompleto(ESTUDIANTES.find((e) => e.id === f.estudianteId) ?? {}),
    grupo: GRUPOS.find((g) => g.id === f.grupoId)?.nombre ?? '',
    materiaNombre: MATERIAS.find((m) => m.id === f.materia)?.nombre ?? f.materia,
    diferencia: typeof f.sugeridaAlGuardar === 'number' ? f.oficial - f.sugeridaAlGuardar : null,
  }));
  const docentes = [...new Map(filas.filter((f) => f.docenteId).map((f) => [f.docenteId, f.docente])).entries()];
  const visibles = filas
    .filter((f) => docente === TODOS || f.docenteId === docente)
    .filter((f) => !soloDiferencias || f.difiere)
    .sort((a, b) => a.docente.localeCompare(b.docente, 'es') || a.grupo.localeCompare(b.grupo, 'es') || a.alumno.localeCompare(b.alumno, 'es'));
  const conDiferencia = filas.filter((f) => f.difiere).length;

  return (
    <div className="widget-bitacora-calificaciones">
      <div className="widget-bitacora-calificaciones-cabecera">
        <div>
          <h2>Bitácora de calificaciones</h2>
          <p>{`Calificación sugerida por el plan de trabajo contra la capturada en Registro de evaluaciones · ciclo ${PLAN_TRABAJO.cicloId} · ${filas.length} capturadas, ${conDiferencia} con diferencia.`}</p>
        </div>
      </div>
      <div className="widget-bitacora-calificaciones-filtros">
        <div className="widget-bitacora-calificaciones-docente">
          <ListaExpandible
            valorActual={docente}
            etiquetaActual={docente === TODOS ? 'Todos los docentes' : persona(docente)}
            opciones={[{ id: TODOS, label: 'Todos los docentes' }, ...docentes.map(([id, nombre]) => ({ id, label: nombre }))]}
            onSeleccionar={setDocente}
          />
        </div>
        <Checkbox checked={soloDiferencias} label="Solo las que no coinciden" onChange={setSoloDiferencias} />
      </div>
      {visibles.length === 0 ? (
        <p className="widget-bitacora-calificaciones-mensaje">{soloDiferencias ? 'Ninguna calificación capturada difiere de la sugerida.' : 'Aún no hay calificaciones capturadas en este ciclo.'}</p>
      ) : (
        <div className="widget-bitacora-calificaciones-tabla-wrap">
          <table className="widget-bitacora-calificaciones-tabla">
            <thead>
              <tr>
                <th>Docente</th>
                <th>Grupo</th>
                <th>Materia</th>
                <th>Alumno</th>
                <th title="La que vio el docente al guardar">Sugerida al guardar</th>
                <th title="La que da hoy el plan de trabajo">Sugerida hoy</th>
                <th>Capturada</th>
                <th>Dif.</th>
                <th>Motivo</th>
                <th>Capturó</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => (
                <tr key={f.id} className={f.diferencia !== null && Math.abs(f.diferencia) >= DIFERENCIA_GRANDE ? 'widget-bitacora-calificaciones-grande' : ''}>
                  <td>{f.docente || '—'}</td>
                  <td>{f.grupo || '—'}</td>
                  <td className="widget-bitacora-calificaciones-texto">{f.materiaNombre}</td>
                  <td className="widget-bitacora-calificaciones-texto">{f.alumno}</td>
                  <td className="widget-bitacora-calificaciones-numero">{textoSugerida(f.sugeridaAlGuardar)}</td>
                  <td className="widget-bitacora-calificaciones-numero">{textoSugerida(f.sugeridaActual)}</td>
                  <td className="widget-bitacora-calificaciones-numero widget-bitacora-calificaciones-oficial">{f.oficial}</td>
                  <td className="widget-bitacora-calificaciones-numero">{f.diferencia === null ? (f.difiere ? '≠' : '') : (f.diferencia > 0 ? `+${f.diferencia}` : f.diferencia || '')}</td>
                  <td className="widget-bitacora-calificaciones-texto">{f.motivo || '—'}</td>
                  <td>{f.capturadaPor ? `${persona(f.capturadaPor) || 'Otra cuenta'} · ${fechaCorta(f.capturadaEn?.slice(0, 10))}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
