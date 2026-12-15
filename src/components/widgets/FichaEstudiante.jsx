import { useState } from 'react';
import BadgeDinamico from '../base/BadgeDinamico.jsx';
import Modal from '../base/Modal.jsx';
import BotonS from '../base/BotonS.jsx';
import OpcionesRegistro from './OpcionesRegistro.jsx';
import EstadoConfirmado from './EstadoConfirmado.jsx';
import CodigoQR from './CodigoQR.jsx';
import {
  Accesos, AnilloIndicador, AvanceNivel, Bloque, BotonIcono, CabeceraPerfil, Columnas, Dato, DetalleIndicador, FilaClase, Indicador, Indicadores, Perfil, Progreso, Vacio,
} from './PiezasPerfil.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { filtrarEstudiantes, nombreCompleto, nombreDeCatalogo, registroActivo, segunEstado, textoCuatrimestre } from '../../utils/registros.js';
import { claseEnCurso, inscripcionDelEstudiante, tramosHorario } from '../../utils/inscripciones.js';
import { COLORES_DIA } from '../../utils/horarioEscolar.js';
import { useAhora } from '../../hooks/useAhora.js';
import { CALIFICACION_APROBATORIA, formatoPromedio } from '../../utils/kardex.js';
import { NIVELES_RENDIMIENTO, formatoPuntos, nivelDeRendimiento, sugeridaDe } from '../../utils/planTrabajo.js';
import { fechaCorta, hoyLocal } from '../../utils/fechas.js';
import { veBoletas } from '../../utils/permisos.js';
import '../../styles/widgets/FichaEstudiante.css';

export default function FichaEstudiante() {
  const {
    ESTUDIANTES, GRUPOS, PARENTESCOS, PROGRAMAS_EDUCATIVOS, TIEMPOS, MODALIDADES, MATERIAS, PERSONAL, INSCRIPCIONES, HORAS_CLASE,
    KARDEX, REPORTES, TIPOS_REPORTE, PLAN_TRABAJO, CICLOS, cicloActivoId, CARGA, eliminarEstudiante, editarEstudiante,
  } = useRegistros();
  const ahora = useAhora();
  const [qrAmpliado, setQrAmpliado] = useState(false);
  const { terminoBusqueda, registroSeleccionadoId, abrirEdicionRegistro, filtroEstado, abrirEstudianteEn } = useUI();
  const { puede, puedeAccion, rolesSesion, rolActivo } = useAuth();
  const puedeEditar = puedeAccion('matricula', 'estudiantes.editar');
  const puedeEstado = puedeAccion('matricula', 'estudiantes.estado');
  const puedeEliminar = puede('matricula', 'editar');
  const alumno = registroActivo(segunEstado(filtrarEstudiantes(ESTUDIANTES, GRUPOS, terminoBusqueda), filtroEstado), registroSeleccionadoId);

  if (!alumno) {
    let mensaje = 'Registra a los estudiantes con el botón «+» de la lista.';
    if (ESTUDIANTES.length > 0) mensaje = 'Elige un estudiante de la lista.';
    else if (CARGA.estudiantes.cargando) mensaje = 'Cargando…';
    return <p className="widget-ficha-estudiante-mensaje">{mensaje}</p>;
  }

  const activo = alumno.activo !== false;
  const grupo = GRUPOS.find((g) => g.id === alumno.grupo);
  const verKardex = puede('kardex');
  const verBitacora = puede('bitacora');
  const verPlan = puede('planTrabajo') && PLAN_TRABAJO.cicloId === cicloActivoId;
  const verBoleta = veBoletas(rolesSesion.filter(rolActivo)) && puede('evaluaciones');

  const kardex = KARDEX.find((k) => k.estudianteId === alumno.id);
  const calificadas = (kardex?.cuatrimestres ?? []).flatMap((c) => c.materias ?? []);
  const acreditadas = calificadas.filter((m) => typeof m.calificacion === 'number' && m.calificacion >= CALIFICACION_APROBATORIA).length;
  const delPlan = grupo ? MATERIAS.filter((m) => m.programaEducativo === grupo.programaEducativo).length : 0;
  const reportes = REPORTES.filter((r) => r.estudianteId === alumno.id && r.cicloId === cicloActivoId);
  const inscripcion = cicloActivoId ? inscripcionDelEstudiante(INSCRIPCIONES, cicloActivoId, alumno) : null;
  const clases = (inscripcion?.materias ?? []).map((m) => ({
    ...m,
    datos: MATERIAS.find((x) => x.id === m.materia),
    docente: PERSONAL.find((p) => p.id === m.docenteId),
    sugerida: verPlan ? sugeridaDe(PLAN_TRABAJO.sugeridas, alumno.id, m.materia) : null,
  }));
  const tipoDe = (id) => nombreDeCatalogo(TIPOS_REPORTE, id);
  const ciclo = CICLOS.find((c) => c.id === cicloActivoId);
  const hayClases = ciclo?.estado === 'en-curso' && !(ciclo.asuetos ?? []).includes(hoyLocal());
  const iniciales = [alumno.nombre, alumno.primerApellido].map((x) => (x ?? '').charAt(0)).join('').toUpperCase();
  const contexto = [
    grupo ? nombreDeCatalogo(PROGRAMAS_EDUCATIVOS, grupo.programaEducativo) : null,
    grupo?.nombre,
    grupo ? nombreDeCatalogo(MODALIDADES, grupo.modalidad) : null,
    textoCuatrimestre(alumno.cuatrimestre),
  ].filter(Boolean).join(' · ');
  const tienePromedio = kardex && kardex.totalMaterias > 0;

  const cabecera = (
    <CabeceraPerfil
      avatar={iniciales}
      tono={alumno.genero === 'mujer' ? 'morado' : 'azul'}
      nombre={nombreCompleto(alumno)}
      insignia={<BadgeDinamico texto={alumno.matricula} icono="ri-id-card-line" tono="gris" title="Matrícula" />}
      contexto={contexto || 'Sin grupo asignado'}
      acciones={puedeEditar || puedeEstado || puedeEliminar ? (
        <>
          {puedeEstado && <EstadoConfirmado tamano="grande" encendido={activo} descripcion={`a ${nombreCompleto(alumno)}`} onCambiar={(valor) => editarEstudiante(alumno.id, { activo: valor })} />}
          {(puedeEditar || puedeEliminar) && (
            <OpcionesRegistro
              descripcion={`a ${nombreCompleto(alumno)} (matrícula ${alumno.matricula})`}
              onEditar={puedeEditar ? () => abrirEdicionRegistro(alumno.id) : null}
              onEliminar={puedeEliminar ? () => eliminarEstudiante(alumno.id) : null}
            />
          )}
        </>
      ) : null}
    />
  );

  const aprobado = tienePromedio && kardex.promedioGeneral >= CALIFICACION_APROBATORIA;
  const izquierda = (
    <>
      <Bloque titulo="Contacto" accion={<BotonIcono icono="ri-qr-code-line" titulo="Ampliar código QR" onClick={() => setQrAmpliado(true)} />}>
        <Dato icono="ri-phone-line" etiqueta="Teléfono" valor={alumno.telefono} copiable />
        <Dato icono="ri-mail-line" etiqueta="Correo" valor={alumno.correo} copiable />
      </Bloque>
      <Bloque titulo="Tutor">
        {alumno.tutorPropio ? <Vacio>Se representa a sí mismo (mayor de edad).</Vacio> : (
          <>
            <Dato icono="ri-parent-line" etiqueta={nombreDeCatalogo(PARENTESCOS, alumno.tutorParentesco) || 'Tutor'} valor={alumno.tutorNombre} />
            <Dato icono="ri-phone-line" etiqueta="Teléfono" valor={alumno.tutorTelefono} copiable />
            <Dato icono="ri-mail-line" etiqueta="Correo" valor={alumno.tutorCorreo} copiable />
          </>
        )}
      </Bloque>
      <Bloque titulo="Académico">
        <Dato icono="ri-group-line" etiqueta="Grupo" valor={grupo?.nombre ?? ''} />
        <Dato icono="ri-graduation-cap-line" etiqueta="Programa educativo" valor={grupo ? nombreDeCatalogo(PROGRAMAS_EDUCATIVOS, grupo.programaEducativo) : ''} />
        <Dato icono="ri-calendar-event-line" etiqueta="Modalidad" valor={grupo ? nombreDeCatalogo(MODALIDADES, grupo.modalidad) : ''} />
        <Dato icono="ri-time-line" etiqueta="Tiempo" valor={nombreDeCatalogo(TIEMPOS, alumno.tiempo)} />
      </Bloque>
    </>
  );

  const derecha = (
    <>
      <Bloque titulo={`Clases del ciclo ${cicloActivoId ?? ''}`.trim()}>
        {clases.length === 0 ? <Vacio>Sin materias inscritas en el ciclo.</Vacio> : (
          <>
            {inscripcion?.personalizada && <p className="widget-ficha-estudiante-nota">Horario personalizado</p>}
            {clases.map((c) => {
              const primerDia = [...(c.horario ?? [])].sort((a, b) => a.dia - b.dia)[0]?.dia;
              const nivel = c.sugerida ? NIVELES_RENDIMIENTO[nivelDeRendimiento(c.sugerida.acumulado ?? 0)] : null;
              return (
                <FilaClase
                  key={c.materia}
                  acento={COLORES_DIA[primerDia]?.acento}
                  enCurso={hayClases && claseEnCurso(c.horario, HORAS_CLASE, ahora)}
                  titulo={c.datos ? `${c.datos.clave} · ${c.datos.nombre}` : c.materia}
                  lineas={[
                    c.docente ? nombreCompleto(c.docente) : 'Sin docente',
                    (c.horario ?? []).length === 0 ? 'Sin horario' : tramosHorario(c.horario, HORAS_CLASE).map((t) => t.texto).join(' · '),
                  ]}
                  derecha={verPlan && nivel ? <AvanceNivel nivel={nivel} porcentaje={c.sugerida.acumulado ?? 0} texto={`${formatoPuntos(c.sugerida.acumulado ?? 0)} %`} /> : null}
                />
              );
            })}
          </>
        )}
      </Bloque>
      {verBitacora && (
        <Bloque
          titulo="Reportes del ciclo"
          accion={activo && puede('bitacora', 'editar') ? <BotonS variant="claro" onClick={() => abrirEstudianteEn('bitacora', alumno)}>Levantar reporte</BotonS> : null}
        >
          {reportes.length === 0 ? <Vacio>Sin reportes en este ciclo.</Vacio> : (
            <div className="widget-ficha-estudiante-reportes">
              {reportes.slice(0, 5).map((r) => (
                <div key={r.id} className="widget-ficha-estudiante-reporte">
                  <span className="widget-ficha-estudiante-reporte-fecha">{fechaCorta(r.fecha)}</span>
                  <BadgeDinamico texto={tipoDe(r.tipo)} tono="naranja" />
                  <span className="widget-ficha-estudiante-reporte-texto">{r.descripcion}</span>
                </div>
              ))}
            </div>
          )}
        </Bloque>
      )}
      {(verKardex || verBoleta) && (
        <Accesos>
          {verKardex && <BotonS variant="claro" onClick={() => abrirEstudianteEn('kardex', alumno)}><i className="ri-file-user-line" /> Ver kárdex</BotonS>}
          {verBoleta && <BotonS variant="claro" onClick={() => abrirEstudianteEn('evaluaciones', alumno)}><i className="ri-file-list-3-line" /> Ver boleta</BotonS>}
        </Accesos>
      )}
    </>
  );

  return (
    <Perfil activo={activo}>
      {cabecera}
      <Indicadores>
        {verKardex && (
          <Indicador
            etiqueta="Promedio general"
            valor={tienePromedio ? formatoPromedio(kardex.promedioGeneral) : '—'}
            tono={tienePromedio ? (aprobado ? 'verde' : 'rojo') : null}
            visual={<AnilloIndicador valor={tienePromedio ? kardex.promedioGeneral * 10 : 0} color={aprobado ? '#16a34a' : '#dc2626'} icono="ri-medal-line" />}
          />
        )}
        {verKardex && (
          <Indicador
            etiqueta="Materias acreditadas"
            valor={`${acreditadas} de ${delPlan}`}
            icono="ri-book-2-line"
            detalle={<Progreso porcentaje={delPlan ? (acreditadas / delPlan) * 100 : 0} titulo={`${delPlan ? Math.round((acreditadas / delPlan) * 100) : 0} % del plan de estudios`} />}
          />
        )}
        <Indicador etiqueta="Cuatrimestre" valor={textoCuatrimestre(alumno.cuatrimestre)} icono="ri-calendar-2-line" detalle={<DetalleIndicador>{nombreDeCatalogo(TIEMPOS, alumno.tiempo)}</DetalleIndicador>} />
        {verBitacora && (
          <Indicador
            etiqueta="Reportes del ciclo"
            valor={reportes.length}
            icono="ri-alarm-warning-line"
            tono={reportes.length > 0 ? 'naranja' : null}
            detalle={<DetalleIndicador>{cicloActivoId ?? ''}</DetalleIndicador>}
          />
        )}
      </Indicadores>
      <Columnas izquierda={izquierda} derecha={derecha} />
      <Modal abierto={qrAmpliado} titulo={`Código QR · ${alumno.matricula}`} onCerrar={() => setQrAmpliado(false)}>
        <div className="widget-perfil-qr-grande">
          <CodigoQR texto={alumno.matricula} leyenda={nombreCompleto(alumno)} nombreArchivo={`QR_${alumno.matricula}`} />
        </div>
      </Modal>
    </Perfil>
  );
}
