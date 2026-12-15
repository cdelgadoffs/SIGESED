import { useEffect, useRef, useState } from 'react';
import BotonS from '../base/BotonS.jsx';
import IndicadorSync from '../base/IndicadorSync.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { veBoletas } from '../../utils/permisos.js';
import { useUI } from '../../context/UIContext.jsx';
import { filtrarEstudiantes, nombreCompleto, registroActivo, segunEstado, CUATRIMESTRES } from '../../utils/registros.js';
import { acreditadasFuera } from '../../utils/kardex.js';
import { CALIFICACION_MINIMA, evaluacionDe, filasDeBoleta, materiasInscritas } from '../../utils/evaluaciones.js';
import { ALTO_HOJA, ANCHO_HOJA, documentoBoleta } from '../../utils/boleta.js';
import { imprimirDocumento } from '../../utils/impresion.js';
import { useScrollbarPersonalizada } from '../../hooks/useScrollbarPersonalizada.js';
import logoIcom from '../../assets/Icom.png';
import logo55 from '../../assets/55.jpg';
import '../../styles/widgets/VistaPreviaBoleta.css';

const ESPACIO_LEMA = 90;

function Boleta() {
  const { ESTUDIANTES, GRUPOS, EVALUACIONES, KARDEX, MATERIAS, INSCRIPCIONES, PLANTEL, cicloActivoId } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, filtroEstado } = useUI();
  const iframeRef = useRef(null);
  const { contenedorRef: marcoRef, thumb, onScroll, onArrastrarThumb } = useScrollbarPersonalizada();
  const [escala, setEscala] = useState(0);
  const [altoDocumento, setAltoDocumento] = useState(ALTO_HOJA);
  const alumno = registroActivo(segunEstado(filtrarEstudiantes(ESTUDIANTES, GRUPOS, terminoBusqueda), filtroEstado), registroSeleccionadoId);
  const evaluacion = alumno && cicloActivoId ? evaluacionDe(EVALUACIONES, alumno.id, cicloActivoId) : null;

  useEffect(() => {
    const marco = marcoRef.current;
    if (!marco) return undefined;
    const observador = new ResizeObserver(() => setEscala(Math.min(1, marco.clientWidth / ANCHO_HOJA, marco.clientHeight / ALTO_HOJA)));
    observador.observe(marco);
    return () => observador.disconnect();
  }, [evaluacion]);

  if (!evaluacion) {
    const mensaje = alumno && cicloActivoId
      ? `Aún no hay calificaciones guardadas de ${nombreCompleto(alumno)} en el ciclo ${cicloActivoId}. Captúralas y guarda para ver su boleta.`
      : 'Elige un estudiante de la lista para ver su boleta.';
    return <p className="widget-vista-previa-boleta-mensaje">{mensaje}</p>;
  }

  const documento = documentoBoleta({
    institucion: PLANTEL?.institucion ?? '',
    plantel: PLANTEL?.nombre ?? '',
    ciclo: cicloActivoId,
    alumno: nombreCompleto(alumno),
    genero: alumno.genero,
    cuatrimestre: CUATRIMESTRES[(alumno.cuatrimestre ?? 1) - 1],
    filas: filasDeBoleta(materiasInscritas(MATERIAS, INSCRIPCIONES, cicloActivoId, alumno), evaluacion.calificaciones, acreditadasFuera(KARDEX.find((k) => k.estudianteId === alumno.id), cicloActivoId))
      .map((f) => ({ ...f, reprobada: f.calificacion === CALIFICACION_MINIMA })),
    promedio: evaluacion.promedio,
    observaciones: evaluacion.observaciones,
    logoIzquierdo: new URL(logoIcom, window.location.href).href,
    logoDerecho: new URL(logo55, window.location.href).href,
    hoja: true,
  });

  function medirDocumento() {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const boleta = doc.getElementById('boleta');
    const lema = doc.querySelector('#boleta .lema');
    const contenido = boleta ? boleta.getBoundingClientRect().bottom + (lema?.offsetHeight ?? 0) + ESPACIO_LEMA : ALTO_HOJA;
    setAltoDocumento(Math.max(ALTO_HOJA, Math.ceil(contenido)));
  }

  return (
    <div className="widget-vista-previa-boleta">
      <div className="widget-vista-previa-boleta-acciones">
        <IndicadorSync estado={evaluacion.sincronizacion} />
        <BotonS variant="claro" onClick={() => imprimirDocumento(iframeRef.current?.contentWindow)}>Imprimir / PDF</BotonS>
      </div>
      <div className="widget-vista-previa-boleta-zona">
        <div ref={marcoRef} className="widget-vista-previa-boleta-marco" onScroll={onScroll}>
          <div className="widget-vista-previa-boleta-hoja" style={{ width: ANCHO_HOJA * escala, height: altoDocumento * escala }}>
            <iframe
              ref={iframeRef}
              className="widget-vista-previa-boleta-documento"
              title="Boleta de calificaciones"
              srcDoc={documento}
              scrolling="no"
              onLoad={medirDocumento}
              style={{ width: ANCHO_HOJA, height: altoDocumento, transform: `scale(${escala})` }}
            />
          </div>
        </div>
        {thumb.visible && (
          <div
            className="widget-vista-previa-boleta-thumb"
            style={{ height: thumb.alto, top: thumb.top }}
            onMouseDown={onArrastrarThumb}
          />
        )}
      </div>
    </div>
  );
}

export default function VistaPreviaBoleta() {
  const { rolesSesion, rolActivo } = useAuth();
  if (!veBoletas(rolesSesion.filter(rolActivo))) {
    return <p className="widget-vista-previa-boleta-mensaje">La boleta solo la consultan Coordinación, Administración escolar y Secretaría.</p>;
  }
  return <Boleta />;
}
