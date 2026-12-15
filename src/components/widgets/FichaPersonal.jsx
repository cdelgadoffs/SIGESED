import { useState } from 'react';
import BadgeDinamico from '../base/BadgeDinamico.jsx';
import Modal from '../base/Modal.jsx';
import OpcionesRegistro from './OpcionesRegistro.jsx';
import CodigoQR from './CodigoQR.jsx';
import EstadoConfirmado from './EstadoConfirmado.jsx';
import {
  AnilloIndicador, Bloque, BotonIcono, CabeceraPerfil, Columnas, Dato, DetalleIndicador, FilaClase, Indicador, Indicadores, Perfil, Vacio,
} from './PiezasPerfil.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { claseEnCurso, estudiantesDelDocente, materiasDeDocente, tramosHorario } from '../../utils/inscripciones.js';
import { COLORES_DIA } from '../../utils/horarioEscolar.js';
import { NIVELES_RENDIMIENTO, formatoPuntos, nivelDeRendimiento, promedioAcumulado } from '../../utils/planTrabajo.js';
import { hoyLocal } from '../../utils/fechas.js';
import { useAhora } from '../../hooks/useAhora.js';
import { filtrarPersonas, nombreCompleto, nombreDeCatalogo, registroActivo, segunEstado } from '../../utils/registros.js';
import '../../styles/widgets/FichaPersonal.css';

export default function FichaPersonal() {
  const {
    PERSONAL, ROLES, GRUPOS, MATERIAS, INSCRIPCIONES, ESTUDIANTES, HORAS_CLASE, CICLOS, PLAN_TRABAJO, cicloActivoId, CARGA, eliminarPersonal, editarPersonal,
  } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, abrirEdicionRegistro, filtroEstado } = useUI();
  const { puede } = useAuth();
  const ahora = useAhora();
  const [qrAmpliado, setQrAmpliado] = useState(false);
  const puedeEditar = puede('matricula', 'editar');
  const persona = registroActivo(segunEstado(filtrarPersonas(PERSONAL, terminoBusqueda), filtroEstado), registroSeleccionadoId);

  if (!persona) {
    const mensaje = PERSONAL.length === 0 && CARGA.personal.cargando
      ? 'Cargando…'
      : 'Registra al personal administrativo con el botón «+» de la lista.';
    return <p className="widget-ficha-personal-mensaje">{PERSONAL.length > 0 ? 'Elige a una persona de la lista.' : mensaje}</p>;
  }

  const activo = persona.activo !== false;
  const asignadas = materiasDeDocente(INSCRIPCIONES, cicloActivoId, persona.id);
  const grupos = [...new Set(asignadas.map((m) => m.grupoId))].map((id) => GRUPOS.find((g) => g.id === id)).filter(Boolean);
  const alumnos = cicloActivoId ? estudiantesDelDocente(ESTUDIANTES.filter((e) => e.activo !== false), INSCRIPCIONES, cicloActivoId, persona.id) : [];
  const verPlan = puede('planTrabajo') && PLAN_TRABAJO.cicloId === cicloActivoId;
  const rendimiento = verPlan ? promedioAcumulado(PLAN_TRABAJO.sugeridas.filter((s) => s.docenteId === persona.id)) : null;
  const nivel = rendimiento === null ? null : NIVELES_RENDIMIENTO[nivelDeRendimiento(rendimiento)];
  const ciclo = CICLOS.find((c) => c.id === cicloActivoId);
  const hayClases = ciclo?.estado === 'en-curso' && !(ciclo.asuetos ?? []).includes(hoyLocal());
  const iniciales = [persona.nombre, persona.primerApellido].map((x) => (x ?? '').charAt(0)).join('').toUpperCase();
  const roles = persona.roles.map((id) => nombreDeCatalogo(ROLES, id));
  const esDocente = persona.roles.includes('docente');

  const izquierda = (
    <>
      <Bloque titulo="Contacto" accion={<BotonIcono icono="ri-qr-code-line" titulo="Ampliar código QR" onClick={() => setQrAmpliado(true)} />}>
        <Dato icono="ri-phone-line" etiqueta="Teléfono" valor={persona.telefono} copiable />
        <Dato icono="ri-mail-line" etiqueta="Correo" valor={persona.correo} copiable />
      </Bloque>
      <Bloque titulo="Roles">
        {roles.length === 0 ? <Vacio>Sin roles asignados.</Vacio> : (
          <div className="widget-ficha-personal-roles">
            {roles.map((r) => <BadgeDinamico key={r} texto={r} icono="ri-shield-check-line" tono="azul" />)}
          </div>
        )}
      </Bloque>
    </>
  );

  const derecha = (
    <Bloque titulo={`Carga del ciclo ${cicloActivoId ?? ''}`.trim()}>
      {asignadas.length === 0 ? <Vacio>{esDocente ? 'Sin materias asignadas en el ciclo.' : 'No imparte materias.'}</Vacio> : grupos.map((g) => (
        <div key={g.id} className="widget-ficha-personal-grupo">
          <span className="widget-ficha-personal-grupo-nombre">{g.nombre}</span>
          {asignadas.filter((m) => m.grupoId === g.id).map((m, i) => {
            const datos = MATERIAS.find((x) => x.id === m.materia);
            const primerDia = [...(m.horario ?? [])].sort((a, b) => a.dia - b.dia)[0]?.dia;
            return (
              <FilaClase
                key={`${m.materia}:${i}`}
                acento={COLORES_DIA[primerDia]?.acento}
                enCurso={hayClases && claseEnCurso(m.horario, HORAS_CLASE, ahora)}
                titulo={datos ? `${datos.clave} · ${datos.nombre}` : m.materia}
                lineas={[(m.horario ?? []).length === 0 ? 'Sin horario' : tramosHorario(m.horario, HORAS_CLASE).map((t) => t.texto).join(' · ')]}
              />
            );
          })}
        </div>
      ))}
    </Bloque>
  );

  return (
    <Perfil activo={activo}>
      <CabeceraPerfil
        avatar={iniciales}
        tono={persona.genero === 'mujer' ? 'morado' : 'azul'}
        nombre={nombreCompleto(persona)}
        contexto={roles.join(' · ') || 'Sin roles'}
        acciones={puedeEditar ? (
          <>
            <EstadoConfirmado tamano="grande" encendido={activo} descripcion={`a ${nombreCompleto(persona)}`} onCambiar={(valor) => editarPersonal(persona.id, { activo: valor })} />
            <OpcionesRegistro
              descripcion={`a ${nombreCompleto(persona)} del personal`}
              onEditar={() => abrirEdicionRegistro(persona.id)}
              onEliminar={() => eliminarPersonal(persona.id)}
            />
          </>
        ) : null}
      />
      <Indicadores>
        <Indicador etiqueta="Grupos" valor={grupos.length} icono="ri-group-line" detalle={<DetalleIndicador>{cicloActivoId ?? ''}</DetalleIndicador>} />
        <Indicador etiqueta="Materias" valor={asignadas.length} icono="ri-book-open-line" detalle={<DetalleIndicador>en el ciclo</DetalleIndicador>} />
        <Indicador etiqueta="Alumnos" valor={alumnos.length} icono="ri-user-line" detalle={<DetalleIndicador>activos a su cargo</DetalleIndicador>} />
        {verPlan && (
          <Indicador
            etiqueta="Rendimiento de sus grupos"
            valor={rendimiento === null ? '—' : `${formatoPuntos(rendimiento)} %`}
            visual={<AnilloIndicador valor={rendimiento ?? 0} color={nivel?.color ?? '#d1d5db'} icono="ri-line-chart-line" />}
            detalle={<DetalleIndicador>{nivel ? nivel.texto : 'Aún sin registros'}</DetalleIndicador>}
          />
        )}
      </Indicadores>
      <Columnas izquierda={izquierda} derecha={derecha} />
      <Modal abierto={qrAmpliado} titulo="Código QR" onCerrar={() => setQrAmpliado(false)}>
        <div className="widget-perfil-qr-grande">
          <CodigoQR texto={persona.id} leyenda={nombreCompleto(persona)} nombreArchivo={`QR_${nombreCompleto(persona).replace(/\s+/g, '_')}`} />
        </div>
      </Modal>
    </Perfil>
  );
}
