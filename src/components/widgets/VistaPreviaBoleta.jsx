import { useEffect, useRef, useState } from 'react';
import BotonS from '../base/BotonS.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { veBoletas } from '../../utils/permisos.js';
import { useUI } from '../../context/UIContext.jsx';
import { filtrarEstudiantes, nombreCompleto, registroActivo, segunEstado } from '../../utils/registros.js';
import { evaluacionDe } from '../../utils/evaluaciones.js';
import { ALTO_HOJA, ANCHO_HOJA, datosBoleta, documentoBoleta } from '../../utils/boleta.js';
import { imprimirDocumento } from '../../utils/impresion.js';
import { useScrollbarPersonalizada } from '../../hooks/useScrollbarPersonalizada.js';
import logoIcom from '../../assets/Icom.png';
import logo55 from '../../assets/55.jpg';
import '../../styles/widgets/VistaPreviaBoleta.css';

const ESPACIO_LEMA = 90;

function Boleta() {
  const { ESTUDIANTES, GRUPOS, PROGRAMAS_EDUCATIVOS, EVALUACIONES, KARDEX, MATERIAS, INSCRIPCIONES, PLANTEL, cicloActivoId } = useRegistros();
  const { terminoBusqueda, registroSeleccionadoId, filtroEstado } = useUI();
  const { puede } = useAuth();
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
    ...datosBoleta({
      alumno, cicloId: cicloActivoId, evaluacion, MATERIAS, INSCRIPCIONES, KARDEX, PLANTEL, GRUPOS, PROGRAMAS_EDUCATIVOS,
      logoIzquierdo: new URL(logoIcom, window.location.href).href,
      logoDerecho: new URL(logo55, window.location.href).href,
    }),
    hoja: true,
  });

  function medirDocumento() {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const boleta = doc.getElementById('boleta');
    const lema = doc.querySelector('#boleta .lema');
    const notas = doc.querySelector('#boleta .notas');
    const contenido = boleta ? boleta.getBoundingClientRect().bottom + (lema?.offsetHeight ?? 0) + (notas?.offsetHeight ?? 0) + ESPACIO_LEMA : ALTO_HOJA;
    setAltoDocumento(Math.max(ALTO_HOJA, Math.ceil(contenido)));
  }

  return (
    <div className="widget-vista-previa-boleta">
      <div className="widget-vista-previa-boleta-acciones">
        {puede('evaluaciones', 'editar') && <BotonS variant="claro" disabled><i className="ri-mail-send-line" /> Enviar por correo</BotonS>}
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
