import { useState } from 'react';
import AnilloRendimiento from './AnilloRendimiento.jsx';
import CalendarioMovil from './CalendarioMovil.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistros } from '../../context/RegistrosContext.jsx';
import { esEstudiante } from '../../utils/permisos.js';
import { ESTADOS_CICLO, hoyLocal, uniformeDeSemana } from '../../utils/fechas.js';
import '../../styles/widgets/InicioMovil.css';

function enIPhoneSinInstalar() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return ios && !instalada;
}

export default function InicioMovil() {
  const { cuentaActiva, puede, rolesSesion } = useAuth();
  const { CICLOS, cicloActivoId, MI_ESPACIO } = useRegistros();
  const [avisoInstalar, setAvisoInstalar] = useState(enIPhoneSinInstalar);
  const alumno = esEstudiante(rolesSesion);
  const ciclo = alumno ? MI_ESPACIO?.ciclo ?? null : CICLOS.find((c) => c.id === cicloActivoId);
  const estado = ciclo ? ESTADOS_CICLO[ciclo.estado] : null;
  const hoy = hoyLocal();
  const semanaHoy = (ciclo?.semanas ?? []).find((x) => hoy >= x.inicio && hoy <= x.fin);
  const uniforme = semanaHoy ? uniformeDeSemana(semanaHoy.numero) : null;
  const nombre = (cuentaActiva?.nombre ?? '').split(' ')[0];

  return (
    <div className="widget-inicio-movil">
      <section className="widget-inicio-movil-saludo">
        <div className="widget-inicio-movil-cabecera">
          <span className="widget-inicio-movil-hola">{nombre ? `Hola, ${nombre}` : 'Hola'}</span>
          {alumno && MI_ESPACIO?.estudiante?.matricula && (
            <span className="widget-inicio-movil-matricula">
              <small>Matrícula</small>
              {MI_ESPACIO.estudiante.matricula}
            </span>
          )}
        </div>
      </section>

      {ciclo && (alumno || puede('planTrabajo')) && (
        <section className="widget-inicio-movil-rendimiento">
          <AnilloRendimiento tamano={64} />
        </section>
      )}

      {ciclo && (
        <section className="widget-inicio-movil-ciclo">
          <div className="widget-inicio-movil-ciclo-fila">
            <strong className="widget-inicio-movil-ciclo-id">{ciclo.id}</strong>
            {estado && <span className="widget-inicio-movil-ciclo-estado">{ciclo.cerrado ? 'Cerrado' : estado.texto}</span>}
            {uniforme && <span className={`widget-inicio-movil-uniforme widget-inicio-movil-uniforme-${uniforme.id}`}>{uniforme.texto}</span>}
            {ciclo.semanaActual && <span className="widget-inicio-movil-semana">{ciclo.semanaActual.nombre ?? ciclo.semanaActual}</span>}
          </div>
          {(ciclo.semanas ?? []).length > 0 && (
            <div className="widget-inicio-movil-ciclo-semanas">
              {ciclo.semanas.map((s) => {
                const fase = hoy > s.fin ? 'pasada' : hoy >= s.inicio ? 'actual' : 'proxima';
                return <span key={s.numero} className={`widget-inicio-movil-ciclo-tramo widget-inicio-movil-ciclo-${fase}`} title={s.nombre ?? `Semana ${s.numero}`} />;
              })}
            </div>
          )}
        </section>
      )}

      {avisoInstalar && (
        <section className="widget-inicio-movil-instalar">
          <i className="ri-smartphone-line" aria-hidden="true" />
          <p>
            Instala SIGESED en tu iPhone: toca <strong>Compartir</strong> <i className="ri-share-box-line" aria-hidden="true" /> y luego <strong>Agregar a pantalla de inicio</strong>.
          </p>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setAvisoInstalar(false)}>
            <i className="ri-close-line" aria-hidden="true" />
          </button>
        </section>
      )}

      <CalendarioMovil />
    </div>
  );
}
