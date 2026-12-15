import OpcionesRegistro from './OpcionesRegistro.jsx';
import EstadoConfirmado from './EstadoConfirmado.jsx';
import HorariosPersonalizados from './HorariosPersonalizados.jsx';
import {
  AnilloIndicador, AvanceNivel, Bloque, CabeceraPerfil, Columnas, Dato, DetalleIndicador, FilaClase, Indicador, Indicadores, Lista, Perfil, Vacio,
} from './PiezasPerfil.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { nombreCompleto, nombreDeCatalogo, ordenarPorTexto, registroActivo, segunEstado, textoCuatrimestre } from '../../utils/registros.js';
import { coincideBusqueda } from '../../utils/texto.js';
import { claseEnCurso, inscripcionDe, tramosHorario } from '../../utils/inscripciones.js';
import { COLORES_DIA } from '../../utils/horarioEscolar.js';
import { NIVELES_RENDIMIENTO, formatoPuntos, nivelDeRendimiento, promedioAcumulado } from '../../utils/planTrabajo.js';
import { hoyLocal } from '../../utils/fechas.js';
import { useAhora } from '../../hooks/useAhora.js';
import '../../styles/widgets/FichaGrupo.css';

export default function FichaGrupo() {
  const {
    GRUPOS, ESTUDIANTES, PERSONAL, MATERIAS, INSCRIPCIONES, PROGRAMAS_EDUCATIVOS, MODALIDADES, HORAS_CLASE, CICLOS, PLAN_TRABAJO,
    cicloActivoId, CARGA, eliminarGrupo, editarGrupo,
  } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, abrirEdicionRegistro, filtroEstado, abrirEstudianteEn } = useUI();
  const { puede } = useAuth();
  const ahora = useAhora();
  const puedeEditar = puede('matricula', 'editar');
  const grupo = registroActivo(segunEstado(GRUPOS.filter((g) => coincideBusqueda(terminoBusqueda, [g.nombre])), filtroEstado), registroSeleccionadoId);

  if (!grupo) {
    let mensaje = 'Registra los grupos con el botón «+» de la lista.';
    if (GRUPOS.length > 0) mensaje = 'Elige un grupo de la lista.';
    else if (CARGA.grupos.cargando) mensaje = 'Cargando…';
    return <p className="widget-ficha-grupo-mensaje">{mensaje}</p>;
  }

  const activo = grupo.activo !== false;
  const alumnos = ordenarPorTexto(ESTUDIANTES.filter((e) => e.grupo === grupo.id && e.activo !== false), nombreCompleto);
  const materias = inscripcionDe(INSCRIPCIONES, cicloActivoId, grupo.id)?.materias ?? [];
  const docentes = new Set(materias.map((m) => m.docenteId).filter(Boolean));
  const verPlan = puede('planTrabajo') && PLAN_TRABAJO.cicloId === cicloActivoId;
  const sugeridasGrupo = verPlan ? PLAN_TRABAJO.sugeridas.filter((s) => s.grupoId === grupo.id) : [];
  const rendimiento = verPlan ? promedioAcumulado(sugeridasGrupo) : null;
  const nivel = rendimiento === null ? null : NIVELES_RENDIMIENTO[nivelDeRendimiento(rendimiento)];
  const ciclo = CICLOS.find((c) => c.id === cicloActivoId);
  const hayClases = ciclo?.estado === 'en-curso' && !(ciclo.asuetos ?? []).includes(hoyLocal());
  const verEstudiantes = puede('matricula');

  const izquierda = (
    <>
      <Bloque titulo="Datos">
        <Dato icono="ri-graduation-cap-line" etiqueta="Programa educativo" valor={nombreDeCatalogo(PROGRAMAS_EDUCATIVOS, grupo.programaEducativo)} />
        <Dato icono="ri-calendar-event-line" etiqueta="Modalidad" valor={nombreDeCatalogo(MODALIDADES, grupo.modalidad)} />
      </Bloque>
      <Bloque titulo={`Estudiantes (${alumnos.length})`}>
        {alumnos.length === 0 ? <Vacio>Sin estudiantes activos.</Vacio> : (
          <Lista>
            {alumnos.map((e) => (
              <button
                key={e.id}
                type="button"
                className="widget-perfil-fila"
                disabled={!verEstudiantes}
                onClick={() => abrirEstudianteEn('estudiantes', e)}
              >
                <i className={e.genero === 'mujer' ? 'ri-women-line widget-ficha-grupo-mujer' : 'ri-men-line widget-ficha-grupo-hombre'} aria-hidden="true" />
                <span>{nombreCompleto(e)}</span>
                <small>{textoCuatrimestre(e.cuatrimestre)}</small>
              </button>
            ))}
          </Lista>
        )}
      </Bloque>
    </>
  );

  const derecha = (
    <>
      <Bloque titulo={`Clases del ciclo ${cicloActivoId ?? ''}`.trim()}>
        {materias.length === 0 ? <Vacio>Sin inscribir en este ciclo.</Vacio> : materias.map((m) => {
          const datos = MATERIAS.find((x) => x.id === m.materia);
          const docente = PERSONAL.find((p) => p.id === m.docenteId);
          const primerDia = [...(m.horario ?? [])].sort((a, b) => a.dia - b.dia)[0]?.dia;
          const promedio = verPlan ? promedioAcumulado(sugeridasGrupo.filter((s) => s.materia === m.materia)) : null;
          const nivelMateria = promedio === null ? null : NIVELES_RENDIMIENTO[nivelDeRendimiento(promedio)];
          return (
            <FilaClase
              key={m.materia}
              acento={COLORES_DIA[primerDia]?.acento}
              enCurso={hayClases && claseEnCurso(m.horario, HORAS_CLASE, ahora)}
              titulo={datos ? `${datos.clave} · ${datos.nombre}` : m.materia}
              lineas={[
                docente ? nombreCompleto(docente) : 'Sin docente',
                (m.horario ?? []).length === 0 ? 'Sin horario' : tramosHorario(m.horario, HORAS_CLASE).map((t) => t.texto).join(' · '),
              ]}
              derecha={nivelMateria ? <AvanceNivel nivel={nivelMateria} porcentaje={promedio} texto={`${formatoPuntos(promedio)} %`} /> : null}
            />
          );
        })}
      </Bloque>
      <HorariosPersonalizados grupo={grupo} ahora={hayClases ? ahora : null} />
    </>
  );

  return (
    <Perfil activo={activo}>
      <CabeceraPerfil
        avatar={<i className="ri-group-line" aria-hidden="true" />}
        tono={activo ? 'verde' : 'gris'}
        nombre={grupo.nombre}
        contexto={`${nombreDeCatalogo(PROGRAMAS_EDUCATIVOS, grupo.programaEducativo)} · ${nombreDeCatalogo(MODALIDADES, grupo.modalidad)}`}
        acciones={puedeEditar ? (
          <>
            <EstadoConfirmado tamano="grande" encendido={activo} descripcion={`el grupo ${grupo.nombre}`} onCambiar={(valor) => editarGrupo(grupo.id, { activo: valor })} />
            <OpcionesRegistro
              descripcion={`el grupo ${grupo.nombre}`}
              onEditar={() => abrirEdicionRegistro(grupo.id)}
              onEliminar={() => eliminarGrupo(grupo.id)}
            />
          </>
        ) : null}
      />
      <Indicadores>
        <Indicador etiqueta="Estudiantes" valor={alumnos.length} icono="ri-user-line" detalle={<DetalleIndicador>activos</DetalleIndicador>} />
        <Indicador etiqueta="Materias" valor={materias.length} icono="ri-book-open-line" detalle={<DetalleIndicador>{cicloActivoId ?? ''}</DetalleIndicador>} />
        <Indicador etiqueta="Docentes" valor={docentes.size} icono="ri-briefcase-line" detalle={<DetalleIndicador>en el ciclo</DetalleIndicador>} />
        {verPlan && (
          <Indicador
            etiqueta="Rendimiento del grupo"
            valor={rendimiento === null ? '—' : `${formatoPuntos(rendimiento)} %`}
            visual={<AnilloIndicador valor={rendimiento ?? 0} color={nivel?.color ?? '#d1d5db'} icono="ri-line-chart-line" />}
            detalle={<DetalleIndicador>{nivel ? nivel.texto : 'Aún sin registros'}</DetalleIndicador>}
          />
        )}
      </Indicadores>
      <Columnas izquierda={izquierda} derecha={derecha} />
    </Perfil>
  );
}
