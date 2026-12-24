import { CALIFICACION_MINIMA, NO_PRESENTO, evaluacionDe, filasDeBoleta, materiasInscritas } from './evaluaciones.js';
import { acreditadasFuera } from './kardex.js';
import { nombreCompleto, nombreDeCatalogo, CUATRIMESTRES } from './registros.js';

export const LEMA = 'La enseñanza del presente para las generaciones del futuro';

const DEPENDENCIA = 'Secretaría de Educación Pública';
const ENTIDAD = 'Ciudad de México';
const NOTAS = [
  'Escala de calificaciones del 0 al 10, mínima aprobatoria 6.',
  'Esta boleta no es válida: a) como certificado, b) si carece de las firmas autorizadas, c) si presenta raspaduras, enmendaduras, tachaduras, borraduras o cualquier alteración.',
];
const COPIAS = { plantel: 'Expediente', alumno: 'Estudiante' };
const MARCA_ALUMNO = 'Formato estudiante';
const LETRAS = ['Cero', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez'];
const FORMATO_MES = new Intl.DateTimeFormat('es-MX', { month: 'long' });

function enLetra(calificacion) {
  if (Number.isInteger(calificacion)) return LETRAS[calificacion] ?? '';
  return calificacion === NO_PRESENTO ? 'No presentó' : '—';
}

function textoExpedicion(municipio, fecha) {
  const lugar = [municipio, ENTIDAD].filter(Boolean).join(', ');
  const dia = fecha.getDate();
  return `Expedida en ${lugar}, a ${dia === 1 ? 'el día 1' : `los ${dia} días`} del mes de ${FORMATO_MES.format(fecha)} de ${fecha.getFullYear()}.`;
}

const reglasHoja = (p) => `
  ${p}#boleta .lema { position: fixed; left: 0; right: 0; bottom: 8mm; margin: 0; }
  ${p}#boleta .notas { position: fixed; left: 30px; right: 30px; bottom: calc(8mm + 26px); margin: 0; }
  ${p}body { background: white !important; padding: 0 !important; margin: 0 !important; }
  ${p}.container { box-shadow: none !important; border-radius: 0 !important; padding: 10px !important; max-width: 100% !important; }
  ${p}#boleta { border: none !important; border-radius: 0 !important; padding: 20px 30px !important; margin: 0 !important; box-shadow: none !important; }
  ${p}#boleta .header { border-bottom: 3px double #000 !important; }
  ${p}#boleta table th { background: #eee !important; border-bottom: 2px solid #000 !important; }
  ${p}#boleta .promedio { border: 1px solid #000 !important; background: #f4f4f4 !important; }
  ${p}#boleta .firma-sello { margin-top: 70px !important; border-top: none !important; }
  ${p}#boleta .firma-sello .col .linea-firma { border-bottom: 1px solid #000 !important; }
`;

export const ANCHO_HOJA = 816;
export const ALTO_HOJA = 1056;

const ESTILOS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Segoe UI', Roboto, system-ui, sans-serif;
  background: #e9edf2;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.container {
  max-width: 1000px;
  width: 100%;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.12);
  padding: 30px 35px 35px 35px;
}
#boleta {
  font-family: 'Times New Roman', Times, serif;
  background: #ffffff;
  padding: 45px 50px 40px 50px;
  border: 2px solid #1a1a1a;
  border-radius: 4px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
  margin-top: 6px;
  position: relative;
}
#boleta .header-logos { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
#boleta .header-logos img {
  height: 85px;
  width: 85px;
  object-fit: contain;
  flex-shrink: 0;
  transform: translateY(-8px) scale(1.35);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
#boleta .header-logos .header-texto { flex: 1; }
#boleta .lema { margin-top: 70px; text-align: center; font-style: italic; color: #6b7280; font-size: 15px; }
#boleta .header { position: relative; text-align: center; border-bottom: 3px double #1a1a1a; padding-bottom: 12px; margin-bottom: 18px; }
#boleta .copia { position: absolute; right: 0; bottom: -11px; background: #fff; border: 1px solid #1a1a1a; border-radius: 3px; padding: 2px 8px; font-size: 10px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #1a1a1a; }
#boleta .marca-agua { position: absolute; inset: 0; overflow: hidden; pointer-events: none; display: flex; align-items: center; justify-content: center; }
#boleta .marca-agua span { transform: rotate(-35deg); font-size: 52px; font-weight: 700; letter-spacing: 6px; white-space: nowrap; text-transform: uppercase; color: rgba(0, 0, 0, 0.07); }
#boleta .header h1 { font-size: 23px; font-weight: 700; letter-spacing: 1px; white-space: nowrap; color: #000000; margin: 0; text-transform: uppercase; }
#boleta .header h2 { font-size: 17px; font-weight: 400; color: #1e1e1e; margin: 2px 0 6px 0; letter-spacing: 1px; }
#boleta .header .dependencia { font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #1e1e1e; }
#boleta .header .claves { font-size: 12px; color: #333; letter-spacing: 0.5px; margin: 1px 0 4px 0; }
#boleta .header .titulo-boleta { font-size: 20px; font-weight: 700; text-transform: uppercase; letter-spacing: 4px; color: #0b1a3a; margin-top: 6px; }
#boleta .header .periodo {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  border-top: 1px solid #aaa;
  display: inline-block;
  padding-top: 6px;
  padding-left: 20px;
  padding-right: 20px;
  margin-top: 4px;
}
#boleta .alumno-nombre {
  font-size: 19px;
  font-weight: 600;
  padding: 10px 20px;
  background: #f5f7fa;
  border: 1px solid #b0b8c4;
  border-radius: 4px;
  margin-bottom: 14px;
  color: #0b1a3a;
}
#boleta .alumno-nombre span { font-weight: 400; color: #000; }
#boleta .alumno-fila { display: flex; gap: 12px; margin-bottom: 14px; }
#boleta .alumno-fila .alumno-nombre { flex: 1; margin-bottom: 0; }
#boleta .alumno-fila .alumno-cuatrimestre { flex: 0 0 auto; white-space: nowrap; }
#boleta .leyenda { font-size: 14px; line-height: 1.5; color: #1a1a1a; margin: -6px 0 10px 0; text-align: justify; }
#boleta table td.letra { text-align: center; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; color: #333; white-space: nowrap; }
#boleta table { width: 100%; border-collapse: collapse; margin: 6px 0 18px 0; font-size: 16px; }
#boleta table th {
  text-align: left;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
  background: #eef2f6;
  color: #1a1a1a;
  border-bottom: 2px solid #000000;
  padding: 10px 10px;
  font-weight: 700;
}
#boleta table td { padding: 10px 10px; border-bottom: 1px solid #d8dde5; }
#boleta table tr:last-child td { border-bottom: none; }
#boleta table td:last-child { text-align: center; font-weight: 700; font-size: 17px; }
#boleta table td.reprobada { color: #c62828; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#boleta .promedio {
  background: #f4f7fc;
  padding: 14px 20px;
  border-radius: 4px;
  border: 1px solid #b0b8c4;
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 19px;
  font-weight: 700;
}
#boleta .promedio .valor { color: #0b1a3a; font-size: 22px; background: white; padding: 2px 20px; border-radius: 4px; border: 1px solid #a0aaba; }
#boleta .obs { margin-top: 22px; padding-top: 14px; border-top: 1px solid #b0b8c4; }
#boleta .obs label { font-weight: 700; font-size: 15px; color: #1a1a1a; }
#boleta .obs .obs-texto { white-space: pre-wrap; font-size: 15px; line-height: 1.6; margin-top: 6px; padding-bottom: 6px; }
#boleta .expedida { margin-top: 10px; font-size: 14px; text-align: center; color: #1a1a1a; }
#boleta .firma-sello { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 70px; padding-top: 0px; }
#boleta .firma-sello .col { text-align: center; width: 45%; }
#boleta .firma-sello.solo-sello { justify-content: center; }
#boleta .firma-sello .col .linea-firma { border-bottom: 1px solid #000000; height: 32px; margin-bottom: 2px; }
#boleta .firma-sello .col .etiqueta { font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #1a1a1a; }
#boleta .firma-sello .col .sub { font-size: 13px; font-weight: 500; color: #000; margin-top: 2px; text-transform: uppercase; }
#boleta .notas { margin: 34px 0 0 0; padding-left: 16px; list-style-position: outside; font-size: 10.5px; line-height: 1.4; color: #444; text-transform: uppercase; }
@page { size: letter; margin: 1cm; }
@media print { ${reglasHoja('')} }
@media screen {
  ${reglasHoja('html.hoja ')}
  html.hoja body { padding: 1cm !important; }
  html.hoja .container-alumno { display: none; }
  html.hoja #boleta .lema { left: 1cm; right: 1cm; bottom: calc(8mm + 1cm); }
  html.hoja #boleta .notas { left: calc(1cm + 30px); right: calc(1cm + 30px); bottom: calc(8mm + 1cm + 26px); }
}
@media (max-width: 700px) {
  .container { padding: 12px; }
  #boleta { padding: 18px 14px !important; }
  #boleta .header h1 { font-size: 20px; }
  #boleta .header .titulo-boleta { font-size: 16px; letter-spacing: 2px; }
  #boleta .firma-sello { flex-direction: column; align-items: center; gap: 30px; margin-top: 80px; }
  #boleta .firma-sello .col { width: 100%; }
  #boleta .notas { position: static !important; margin-top: 30px !important; }
}
`;

function escapar(texto = '') {
  return String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const TRATAMIENTO = { mujer: 'Alumna', hombre: 'Alumno' };

export function tituloBoleta(alumno, ciclo) {
  return `${alumno} - ${ciclo}`;
}

function cuerpoBoleta({ institucion, plantel, acuerdo, cct, municipio, programa, fechaEmision, ciclo, alumno, genero, cuatrimestre, filas, promedio, observaciones, logoIzquierdo, logoDerecho }, conLema = true, copia = 'plantel') {
  const renglones = filas.map((f) => `<tr><td>${escapar(f.materia)}</td><td class="letra">${escapar(enLetra(f.calificacion))}</td><td${f.reprobada ? ' class="reprobada"' : ''}>${escapar(f.calificacion)}</td></tr>`).join('');
  const claves = [acuerdo && `No. de acuerdo ${acuerdo}`, cct && `C.C.T. ${cct}`].filter(Boolean).join(' · ');
  const obs = (observaciones || '').trim();
  const deAlumno = copia === 'alumno';
  return `<div id="boleta">
  ${deAlumno ? `<div class="marca-agua"><span>${escapar(MARCA_ALUMNO)}</span></div>` : ''}
  <div class="header header-logos">
    <img src="${escapar(logoIzquierdo)}" alt="Logo ICOM" />
    <div class="header-texto">
      <h1>${escapar(institucion)}</h1>
      <h2>${escapar(plantel)}</h2>
      <div class="dependencia">${escapar(DEPENDENCIA)}</div>
      ${claves ? `<div class="claves">${escapar(claves)}</div>` : ''}
      <div class="titulo-boleta">Boleta de Calificaciones</div>
      <div class="periodo">Ciclo Escolar ${escapar(ciclo)}</div>
    </div>
    <img src="${escapar(logoDerecho)}" alt="Logo 55 aniversario" />
    <div class="copia">${escapar(COPIAS[copia])}</div>
  </div>
  <div class="alumno-fila">
    <div class="alumno-nombre">${TRATAMIENTO[genero] ?? 'Alumno(a)'}: <span>${escapar(alumno)}</span></div>
    ${cuatrimestre ? `<div class="alumno-nombre alumno-cuatrimestre"><span>${escapar(cuatrimestre)}</span></div>` : ''}
  </div>
  <p class="leyenda">Resultados bimestrales obtenidos en las materias especificadas a continuación${programa ? `, correspondientes al plan de la carrera de <strong>${escapar(programa)}</strong>` : ''}.</p>
  <table>
    <thead><tr><th>Materia</th><th style="text-align:center;">Letra</th><th style="text-align:center;">Calificación</th></tr></thead>
    <tbody>${renglones}</tbody>
  </table>
  <div class="promedio"><span>PROMEDIO GENERAL</span><span class="valor">${promedio.toFixed(2)}</span></div>
  <div class="expedida">${escapar(textoExpedicion(municipio, fechaEmision))}</div>
  <div class="obs">
    <label>Observaciones:</label>
    <div class="obs-texto">${escapar(obs || 'Ninguna.')}</div>
  </div>
  <div class="firma-sello${deAlumno ? ' solo-sello' : ''}">
    ${deAlumno ? '' : `<div class="col"><div class="linea-firma"></div><div class="etiqueta">Firma de conformidad</div><div class="sub">${escapar(alumno)}</div></div>`}
    <div class="col"><div class="linea-firma"></div><div class="etiqueta">Sello de la Institución</div><div class="sub">${escapar(institucion)}</div></div>
  </div>
  ${conLema ? `<ol class="notas">${NOTAS.map((n) => `<li>${escapar(n)}</li>`).join('')}</ol>
  <div class="lema">${escapar(LEMA)}</div>` : ''}
</div>`;
}

function envolver(titulo, cuerpo, hoja) {
  return `<!DOCTYPE html>
<html lang="es"${hoja ? ' class="hoja"' : ''}>
<head>
<meta charset="UTF-8" />
<title>${escapar(titulo)}</title>
<style>${ESTILOS}</style>
</head>
<body>
${cuerpo}
</body>
</html>`;
}

function copiasBoleta(lista) {
  const hojas = lista.flatMap((datos) => ['plantel', 'alumno'].map((copia) => ({ datos, copia })));
  return hojas
    .map(({ datos, copia }, i) => `<div class="container container-${copia}"${i < hojas.length - 1 ? ' style="break-after: page;"' : ''}>\n${cuerpoBoleta(datos, i === 0, copia)}\n</div>`)
    .join('\n');
}

export function documentoBoleta({ hoja = false, ...datos }) {
  return envolver(tituloBoleta(datos.alumno, datos.ciclo), copiasBoleta([datos]), hoja);
}

export function documentoBoletas(lista, titulo) {
  return envolver(titulo, copiasBoleta(lista), false);
}


export function datosBoleta({ alumno, cicloId, evaluacion, MATERIAS, INSCRIPCIONES, KARDEX, PLANTEL, GRUPOS, PROGRAMAS_EDUCATIVOS, logoIzquierdo, logoDerecho, fechaEmision = new Date() }) {
  const grupo = GRUPOS.find((g) => g.id === alumno.grupo);
  return {
    institucion: PLANTEL?.institucion ?? '',
    plantel: PLANTEL?.nombre ?? '',
    acuerdo: PLANTEL?.acuerdo ?? '',
    cct: PLANTEL?.cct ?? '',
    municipio: PLANTEL?.municipio ?? '',
    programa: grupo ? nombreDeCatalogo(PROGRAMAS_EDUCATIVOS, grupo.programaEducativo) : '',
    fechaEmision,
    ciclo: cicloId,
    alumno: nombreCompleto(alumno),
    genero: alumno.genero,
    cuatrimestre: CUATRIMESTRES[(alumno.cuatrimestre ?? 1) - 1],
    filas: filasDeBoleta(materiasInscritas(MATERIAS, INSCRIPCIONES, cicloId, alumno), evaluacion.calificaciones, acreditadasFuera(KARDEX.find((k) => k.estudianteId === alumno.id), cicloId))
      .map((f) => ({ ...f, reprobada: f.calificacion === CALIFICACION_MINIMA })),
    promedio: evaluacion.promedio,
    observaciones: evaluacion.observaciones,
    logoIzquierdo,
    logoDerecho,
  };
}

export function boletasPendientes(estudiantes, evaluaciones, materias, inscripciones, cicloId) {
  return estudiantes.filter((e) => e.activo !== false
    && materiasInscritas(materias, inscripciones, cicloId, e).length > 0
    && !evaluacionDe(evaluaciones, e.id, cicloId)).length;
}

export function boletasDelCiclo(estudiantes, evaluaciones, cicloId) {
  return estudiantes
    .filter((e) => e.activo !== false)
    .map((alumno) => ({ alumno, evaluacion: evaluacionDe(evaluaciones, alumno.id, cicloId) }))
    .filter((b) => b.evaluacion)
    .sort((a, b) => nombreCompleto(a.alumno).localeCompare(nombreCompleto(b.alumno), 'es'));
}