import Card from '../base/Card.jsx';
import BadgeDinamico from '../base/BadgeDinamico.jsx';
import BotonS from '../base/BotonS.jsx';
import Modal from '../base/Modal.jsx';
import HorariosPersonalizados from './HorariosPersonalizados.jsx';
import BotonHorarioPersonalizado from './BotonHorarioPersonalizado.jsx';
import AnilloRendimiento from './AnilloRendimiento.jsx';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { esAdministradorTI, esSoloDocente } from '../../utils/permisos.js';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { ESTADOS_CICLO, diasEntre, fechaDiaMes, hoyLocal } from '../../utils/fechas.js';
import { claseEnCurso, inscripcionDe, personalizadasDe, tramosHorario, tipoHorario } from '../../utils/inscripciones.js';
import { useAhora } from '../../hooks/useAhora.js';
import { nombreCompleto, nombreDeCatalogo } from '../../utils/registros.js';
import '../../styles/widgets/ResumenCiclo.css';

function Dato({ etiqueta, valor, detalle }) {
  return (
    <div className="widget-resumen-ciclo-dato">
      <span className="widget-resumen-ciclo-dato-etiqueta">{etiqueta}</span>
      <span className="widget-resumen-ciclo-dato-valor">{valor}</span>
      {detalle && <span className="widget-resumen-ciclo-dato-detalle">{detalle}</span>}
    </div>
  );
}

function avanceDe(ciclo, hoy) {
  if (!ciclo.fechaInicio || !ciclo.fechaFin) return null;
  if (hoy < ciclo.fechaInicio) return 0;
  if (hoy > ciclo.fechaFin) return 100;
  const total = diasEntre(ciclo.fechaInicio, ciclo.fechaFin) + 1;
  return Math.round(((diasEntre(ciclo.fechaInicio, hoy) + 1) / total) * 100);
}

export default function ResumenCiclo() {
  const { CICLOS, cicloActivoId, GRUPOS, MODALIDADES, MATERIAS, HORAS_CLASE, PERSONAL, INSCRIPCIONES, CARGA } = useRegistros();
  const { abrirPanelControl, setGrupoEnInscripcionId } = useUI();
  const { puede, rolesSesion, rolActivo, cuentaActiva } = useAuth();
  const soloDocente = esSoloDocente(rolesSesion.filter(rolActivo));
  const ahora = useAhora();
  const superusuario = puede('inicio', 'editar') && esAdministradorTI(rolesSesion.filter(rolActivo));
  const [porEditar, setPorEditar] = useState(null);
  const ciclo = CICLOS.find((c) => c.id === cicloActivoId);
  const hoy = hoyLocal();

  if (!ciclo) {
    return (
      <div className="widget-resumen-ciclo-mensaje">
        <p>{CARGA.ciclos.cargando ? 'Cargando…' : 'Aún no hay ciclos escolares.'}</p>
        {!CARGA.ciclos.cargando && <BotonS variant="claro" onClick={() => abrirPanelControl('calendarizacion')}>Crear la calendarización anual</BotonS>}
      </div>
    );
  }

  const estado = ESTADOS_CICLO[ciclo.estado] ?? ESTADOS_CICLO['sin-configurar'];
  const inscritos = GRUPOS
    .map((g) => ({ grupo: g, materias: inscripcionDe(INSCRIPCIONES, ciclo.id, g.id)?.materias ?? [] }))
    .map((e) => (soloDocente ? { ...e, materias: e.materias.filter((m) => m.docenteId === cuentaActiva?.usuario) } : e))
    .filter((e) => e.materias.length > 0 || (soloDocente && personalizadasDe(INSCRIPCIONES, ciclo.id, e.grupo.id).some((p) => p.materias.some((m) => m.docenteId === cuentaActiva?.usuario))));
  const clasesHoy = ciclo.estado === 'en-curso' && !ciclo.asuetoHoy;
  const docentes = new Set(inscritos.flatMap((e) => e.materias.map((m) => m.docenteId)).filter(Boolean));
  const totalMaterias = inscritos.reduce((n, e) => n + e.materias.length, 0);
  const avance = avanceDe(ciclo, hoy);

  let tiempo = { etiqueta: 'Duración', valor: '—' };
  if (ciclo.estado === 'proximo') {
    const faltan = diasEntre(hoy, ciclo.fechaInicio);
    tiempo = { etiqueta: 'Comienza en', valor: `${faltan} ${faltan === 1 ? 'día' : 'días'}`, detalle: fechaDiaMes(ciclo.fechaInicio) };
  } else if (ciclo.estado === 'en-curso') {
    const restan = diasEntre(hoy, ciclo.fechaFin);
    tiempo = { etiqueta: 'Termina en', valor: `${restan} ${restan === 1 ? 'día' : 'días'}`, detalle: fechaDiaMes(ciclo.fechaFin) };
  } else if (ciclo.estado === 'concluido') {
    tiempo = { etiqueta: 'Terminó', valor: fechaDiaMes(ciclo.fechaFin) };
  }

  return (
    <div className="widget-resumen-ciclo">
      <Card>
        <div className="widget-resumen-ciclo-encabezado">
          <span className="widget-resumen-ciclo-titulo">Ciclo escolar {ciclo.id}</span>
          {ciclo.cerrado
            ? <BadgeDinamico texto="Cerrado" icono="ri-lock-line" tono="gris" />
            : ciclo.iniciado && <BadgeDinamico texto="Iniciado" icono="ri-play-circle-line" tono="verde" />}
          <BadgeDinamico texto={estado.texto} tono={estado.tono} />
        </div>
        <div className="widget-resumen-ciclo-datos">
          <Dato etiqueta="Semana actual" valor={ciclo.semanaActual?.nombre ?? '—'} detalle={ciclo.asuetoHoy ? 'Hoy es asueto' : null} />
          <Dato {...tiempo} />
          <div className="widget-resumen-ciclo-dato widget-resumen-ciclo-rendimiento">
            <AnilloRendimiento />
            <div className="widget-resumen-ciclo-conteos">
              <span><strong>{inscritos.length}</strong>{inscritos.length === 1 ? ' grupo' : ' grupos'}</span>
              <span><strong>{totalMaterias}</strong>{totalMaterias === 1 ? ' materia' : ' materias'}</span>
              {!soloDocente && <span><strong>{docentes.size}</strong>{docentes.size === 1 ? ' docente' : ' docentes'}</span>}
            </div>
          </div>
        </div>
        {avance !== null && (
          <div className="widget-resumen-ciclo-avance">
            <div className="widget-resumen-ciclo-avance-texto">
              <span>Avance del ciclo</span>
              <span>{`${avance}%`}</span>
            </div>
            <div className="widget-resumen-ciclo-barra"><div style={{ width: `${avance}%` }} /></div>
          </div>
        )}
      </Card>

      {inscritos.length === 0 ? (
        <p className="widget-resumen-ciclo-vacio">Ningún grupo está inscrito en este ciclo.</p>
      ) : inscritos.map(({ grupo, materias }) => {
        const tipo = tipoHorario(grupo, MODALIDADES);
        return (
          <Card key={grupo.id}>
            <div className="widget-resumen-ciclo-grupo">
              <span className="widget-resumen-ciclo-grupo-nombre">{grupo.nombre}</span>
              <BadgeDinamico texto={nombreDeCatalogo(MODALIDADES, grupo.modalidad)} tono="gris" />
              <span className="widget-resumen-ciclo-grupo-accion">
                {superusuario
                  ? <BotonS variant="claro" onClick={() => setPorEditar(grupo)}>Editar horario</BotonS>
                  : !ciclo.cerrado && <BotonHorarioPersonalizado grupoId={grupo.id} />}
              </span>
            </div>
            <div className="widget-resumen-ciclo-materias">
              {materias.map((m) => {
                const materia = MATERIAS.find((x) => x.id === m.materia);
                const docente = PERSONAL.find((p) => p.id === m.docenteId);
                const enCurso = clasesHoy && claseEnCurso(m.horario, HORAS_CLASE, ahora);
                return (
                  <div key={m.materia} className={'widget-resumen-ciclo-materia' + (enCurso ? ' widget-resumen-ciclo-en-curso' : '')}>
                    <span className="widget-resumen-ciclo-materia-nombre">
                      {enCurso && <span className="widget-resumen-ciclo-en-curso-etiqueta">En curso</span>}
                      {materia ? `${materia.clave} · ${materia.nombre}` : m.materia}
                    </span>
                    <span>{docente ? nombreCompleto(docente) : 'Sin docente'}</span>
                    <span className="widget-resumen-ciclo-materia-horario">
                      {tipo === null ? 'Sin horario (Online)' : m.horario.length === 0 ? 'Sin horario' : tramosHorario(m.horario, HORAS_CLASE).map((t, k) => (
                        <span key={k} className={`widget-resumen-ciclo-dia widget-resumen-ciclo-dia-${t.dia}`}>{t.texto}</span>
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
            <HorariosPersonalizados grupo={grupo} docenteId={soloDocente ? cuentaActiva?.usuario : null} ahora={clasesHoy ? ahora : null} />
          </Card>
        );
      })}
      <Modal abierto={porEditar !== null} titulo="Editar horario" onCerrar={() => setPorEditar(null)}>
        <p className="widget-resumen-ciclo-modal-texto">
          {`El ciclo escolar ${ciclo.id} ya ${ciclo.cerrado ? 'se concluyó' : 'se inició'}. Como Administrador TI puedes modificar las materias, docentes y horario de ${porEditar?.nombre ?? ''}, pero el cambio puede afectar evaluaciones, boletas y kárdex ya registrados. ¿Continuar?`}
        </p>
        <div className="widget-resumen-ciclo-modal-acciones">
          <BotonS variant="claro" onClick={() => setPorEditar(null)}>Cancelar</BotonS>
          <BotonS variant="claro" onClick={() => { setGrupoEnInscripcionId(porEditar.id); setPorEditar(null); }}>Editar</BotonS>
        </div>
      </Modal>
    </div>
  );
}
