import '../../styles/base/GraficaAnillo.css';

export default function GraficaAnillo({ valor = 0, color = '#2563eb', tamano = 72, grosor = 8, children }) {
  const radio = (tamano - grosor) / 2;
  const perimetro = 2 * Math.PI * radio;
  const lleno = Math.max(0, Math.min(100, valor)) / 100;
  return (
    <div className="base-grafica-anillo" style={{ width: tamano, height: tamano }}>
      <svg width={tamano} height={tamano} viewBox={`0 0 ${tamano} ${tamano}`} aria-hidden="true">
        <circle cx={tamano / 2} cy={tamano / 2} r={radio} fill="none" stroke="#e5e7eb" strokeWidth={grosor} />
        <circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={radio}
          fill="none"
          stroke={color}
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeDasharray={`${perimetro * lleno} ${perimetro}`}
          transform={`rotate(-90 ${tamano / 2} ${tamano / 2})`}
        />
      </svg>
      <div className="base-grafica-anillo-centro">{children}</div>
    </div>
  );
}
