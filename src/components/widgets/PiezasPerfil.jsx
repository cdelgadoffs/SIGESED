import { useState } from 'react';
import GraficaAnillo from '../base/GraficaAnillo.jsx';
import '../../styles/widgets/PiezasPerfil.css';

export function Perfil({ activo, children }) {
  return <div className={'widget-perfil' + (activo ? ' widget-perfil-activo' : '')}>{children}</div>;
}

export function CabeceraPerfil({ avatar, tono = 'azul', nombre, insignia, contexto, acciones }) {
  return (
    <header className="widget-perfil-cabecera">
      <span className={`widget-perfil-avatar widget-perfil-avatar-${tono}`}>{avatar}</span>
      <div className="widget-perfil-identidad">
        <div className="widget-perfil-nombre">
          <h2>{nombre}</h2>
          {insignia}
        </div>
        {contexto && <span className="widget-perfil-contexto">{contexto}</span>}
      </div>
      {acciones && <div className="widget-perfil-acciones">{acciones}</div>}
    </header>
  );
}

export function Indicadores({ children }) {
  return <div className="widget-perfil-indicadores">{children}</div>;
}

export function Indicador({ etiqueta, valor, detalle, tono, icono, visual }) {
  return (
    <div className={'widget-perfil-indicador' + (tono ? ` widget-perfil-indicador-${tono}` : '')}>
      {visual ?? <span className="widget-perfil-indicador-icono"><i className={icono} aria-hidden="true" /></span>}
      <div className="widget-perfil-indicador-textos">
        <span className="widget-perfil-indicador-etiqueta">{etiqueta}</span>
        <strong>{valor}</strong>
        {detalle}
      </div>
    </div>
  );
}

export function DetalleIndicador({ children }) {
  return <span className="widget-perfil-indicador-detalle">{children}</span>;
}

export function AnilloIndicador({ valor, color, icono }) {
  return (
    <GraficaAnillo valor={valor} color={color} tamano={44} grosor={5}>
      <i className={`${icono} widget-perfil-anillo-icono`} aria-hidden="true" />
    </GraficaAnillo>
  );
}

export function Progreso({ porcentaje, titulo }) {
  return (
    <div className="widget-perfil-progreso" title={titulo}>
      <div style={{ width: `${Math.max(0, Math.min(100, porcentaje))}%` }} />
    </div>
  );
}

export function Columnas({ izquierda, derecha }) {
  return (
    <div className="widget-perfil-columnas">
      <div className="widget-perfil-columna">{izquierda}</div>
      <div className="widget-perfil-columna">{derecha}</div>
    </div>
  );
}

export function Bloque({ titulo, children, accion }) {
  return (
    <section className="widget-perfil-bloque">
      <div className="widget-perfil-bloque-titulo">
        <h3>{titulo}</h3>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function Vacio({ children }) {
  return <p className="widget-perfil-vacio">{children}</p>;
}

export function Dato({ icono, etiqueta, valor, copiable }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    navigator.clipboard?.writeText(valor).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    }).catch(() => {});
  };
  return (
    <div className="widget-perfil-dato">
      <i className={icono} aria-hidden="true" />
      <div className="widget-perfil-dato-textos">
        <span>{etiqueta}</span>
        <strong>{valor || 'Sin registrar'}</strong>
      </div>
      {copiable && valor && (
        <button type="button" className="widget-perfil-boton-icono" title={copiado ? 'Copiado' : 'Copiar'} onClick={copiar}>
          <i className={copiado ? 'ri-check-line' : 'ri-file-copy-line'} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function BotonIcono({ icono, titulo, onClick }) {
  return (
    <button type="button" className="widget-perfil-boton-icono widget-perfil-boton-icono-grande" title={titulo} onClick={onClick}>
      <i className={icono} aria-hidden="true" />
    </button>
  );
}

export function FilaClase({ acento, enCurso, titulo, lineas, derecha }) {
  return (
    <div className={'widget-perfil-clase' + (enCurso ? ' widget-perfil-clase-en-curso' : '')} style={{ borderLeftColor: enCurso ? '#2563eb' : acento ?? '#d1d5db' }}>
      <div className="widget-perfil-clase-textos">
        <span className="widget-perfil-clase-titulo">
          {enCurso && <span className="widget-perfil-en-curso">En curso</span>}
          {titulo}
        </span>
        {lineas.filter(Boolean).map((l, i) => <span key={i} className="widget-perfil-clase-linea">{l}</span>)}
      </div>
      {derecha}
    </div>
  );
}

export function AvanceNivel({ nivel, porcentaje, texto }) {
  return (
    <div className="widget-perfil-avance" title="Acumulado en el plan de trabajo">
      <div className="widget-perfil-avance-fila">
        <span style={{ color: nivel.color }}>{nivel.texto}</span>
        <strong>{texto}</strong>
      </div>
      <div className="widget-perfil-avance-barra"><div style={{ width: `${Math.min(100, porcentaje)}%`, background: nivel.color }} /></div>
    </div>
  );
}

export function Lista({ children }) {
  return <div className="widget-perfil-lista">{children}</div>;
}

export function Accesos({ children }) {
  return <div className="widget-perfil-accesos">{children}</div>;
}
