import { useState } from 'react';
import Checkbox from '../base/Checkbox.jsx';
import ListaExpandible from '../base/ListaExpandible.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { nombreCompleto } from '../../utils/registros.js';
import { ESTATUS_REPROGRAMAR, textoSugerida } from '../../utils/planTrabajo.js';
import '../../styles/widgets/BitacoraCalificaciones.css';

const TODOS = 'todos';

export default function BitacoraCalificaciones() {
  const { PLAN_TRABAJO, PERSONAL, ESTUDIANTES, GRUPOS, MATERIAS } = useRegistros();
  const { abrirEvaluacion } = useUI();
  const navega = useAuth().puede('evaluaciones');
  const [docente, setDocente] = useState(TODOS);
  const [soloDiferencias, setSoloDiferencias] = useState(false);
  const persona = (id) => nombreCompleto(PERSONAL.find((p) => p.id === id) ?? {});
  const filas = (PLAN_TRABAJO.bitacora ?? []).map((f) => ({
    ...f,
    docente: persona(f.docenteId),
    alumno: nombreCompleto(ESTUDIANTES.find((e) => e.id === f.estudianteId) ?? {}),
    grupo: GRUPOS.find((g) => g.id === f.grupoId)?.nombre ?? '',
    materiaNombre: MATERIAS.find((m) => m.id === f.materia)?.nombre ?? f.materia,
  }));
  const docentes = [...new Map(filas.filter((f) => f.docenteId).map((f) => [f.docenteId, f.docente])).entries()];
  const visibles = filas
    .filter((f) => docente === TODOS || f.docenteId === docente)
    .filter((f) => !soloDiferencias || f.difiere)
    .sort((a, b) => a.docente.localeCompare(b.docente, 'es') || a.grupo.localeCompare(b.grupo, 'es') || a.alumno.localeCompare(b.alumno, 'es'));

  const reprogramados = PLAN_TRABAJO.registros.filter((r) => r.estatus === ESTATUS_REPROGRAMAR);

  return (
    <div className="widget-bitacora-calificaciones">
      <div className="widget-bitacora-calificaciones-cabecera">
        <div>
          <h2>Bitácora de calificaciones</h2>
        </div>
      </div>
      {reprogramados.length > 0 && (
        <section className="widget-bitacora-calificaciones-reprogramados">
          <h3>{`Exámenes por reprogramar (${reprogramados.length})`}</h3>
          {reprogramados.map((r) => (
            <div key={`${r.grupoId}:${r.materia}:${r.estudianteId}`} className="widget-bitacora-calificaciones-reprogramado">
              <strong>{nombreCompleto(ESTUDIANTES.find((e) => e.id === r.estudianteId) ?? {})}</strong>
              <span>{`${GRUPOS.find((g) => g.id === r.grupoId)?.nombre ?? ''} · ${MATERIAS.find((m) => m.id === r.materia)?.nombre ?? r.materia}`}</span>
              <span>{persona(r.docenteId)}</span>
            </div>
          ))}
        </section>
      )}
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
            <colgroup>
              <col className="widget-bitacora-calificaciones-col-alumno" />
              <col className="widget-bitacora-calificaciones-col-docente" />
              <col className="widget-bitacora-calificaciones-col-calificacion" />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th>Alumno</th>
                <th>Docente</th>
                <th className="widget-bitacora-calificaciones-centro" title="La sugerida que vio el docente al guardar y la que capturó">Sugerida → Capturada</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => (
                <tr
                  key={f.id}
                  className={navega ? 'widget-bitacora-calificaciones-navegable' : undefined}
                  title={navega ? 'Abrir en Registro de evaluaciones' : undefined}
                  onClick={navega ? () => abrirEvaluacion(ESTUDIANTES.find((e) => e.id === f.estudianteId) ?? { id: f.estudianteId }, f.materia) : undefined}
                >
                  <td>
                    <span className="widget-bitacora-calificaciones-principal">{f.alumno}</span>
                    <span className="widget-bitacora-calificaciones-detalle">{[f.grupo, f.materiaNombre].filter(Boolean).join(' · ')}</span>
                  </td>
                  <td>{f.docente || '—'}</td>
                  <td className="widget-bitacora-calificaciones-centro">
                    <span className="widget-bitacora-calificaciones-sugerida">{textoSugerida(f.sugeridaAlGuardar)}</span>
                    <i className="ri-arrow-right-line widget-bitacora-calificaciones-flecha" aria-hidden="true"></i>
                    <span className={'widget-bitacora-calificaciones-oficial' + (f.difiere ? ' widget-bitacora-calificaciones-difiere' : ' widget-bitacora-calificaciones-coincide')}>{f.oficial}</span>
                  </td>
                  <td className={f.motivo ? undefined : 'widget-bitacora-calificaciones-vacio'}>{f.motivo || (f.difiere ? 'Sin motivo' : 'Coincide')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
