import { useRef } from 'react';
import BotonS from '../base/BotonS.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { boletasDelCiclo, boletasPendientes, datosBoleta, documentoBoletas } from '../../utils/boleta.js';
import { imprimirDocumento } from '../../utils/impresion.js';
import logoIcom from '../../assets/Icom.png';
import logo55 from '../../assets/55.jpg';
import '../../styles/widgets/ImprimirBoletasCiclo.css';

export default function ImprimirBoletasCiclo({ exigirCompletas = false }) {
  const { ESTUDIANTES, GRUPOS, PROGRAMAS_EDUCATIVOS, EVALUACIONES, MATERIAS, INSCRIPCIONES, KARDEX, PLANTEL, cicloActivoId } = useRegistros();
  const iframeRef = useRef(null);
  if (!cicloActivoId) return null;
  const boletas = boletasDelCiclo(ESTUDIANTES, EVALUACIONES, cicloActivoId);
  const faltan = exigirCompletas ? boletasPendientes(ESTUDIANTES, EVALUACIONES, MATERIAS, INSCRIPCIONES, cicloActivoId) : 0;

  function imprimir() {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const logoIzquierdo = new URL(logoIcom, window.location.href).href;
    const logoDerecho = new URL(logo55, window.location.href).href;
    const documento = documentoBoletas(
      boletas.map(({ alumno, evaluacion }) => datosBoleta({ alumno, cicloId: cicloActivoId, evaluacion, MATERIAS, INSCRIPCIONES, KARDEX, PLANTEL, GRUPOS, PROGRAMAS_EDUCATIVOS, logoIzquierdo, logoDerecho })),
      `Boletas_${cicloActivoId}`,
    );
    iframe.onload = () => {
      const ventana = iframe.contentWindow;
      const imagenes = Array.from(ventana.document.images);
      Promise.all(imagenes.map((img) => (img.complete ? null : new Promise((listo) => { img.onload = listo; img.onerror = listo; }))))
        .then(() => imprimirDocumento(ventana));
    };
    iframe.srcdoc = documento;
  }

  return (
    <div className="widget-imprimir-boletas-ciclo">
      <BotonS variant="claro" onClick={imprimir} disabled={boletas.length === 0 || faltan > 0}>
        <i className="ri-printer-line" /> Imprimir boletas del ciclo ({boletas.length})
      </BotonS>
      {faltan > 0 && <p className="widget-imprimir-boletas-ciclo-nota">{`Faltan ${faltan} ${faltan === 1 ? 'boleta' : 'boletas'} por guardar.`}</p>}
      <iframe ref={iframeRef} className="widget-imprimir-boletas-ciclo-documento" title="Boletas del ciclo" />
    </div>
  );
}
