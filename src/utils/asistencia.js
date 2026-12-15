export const SEMANAS_DE_CLASE = 6;
export const TOLERANCIA_MINUTOS = 15;
export const RETARDO_MINUTOS = 30;

function sumarDias(iso, dias) {
  const fecha = new Date(`${iso}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

export function sesionesDeClase(horario, ciclo, hoy) {
  const dias = new Set(horario.map((h) => h.dia));
  const asuetos = ciclo.asuetos ?? [];
  return (ciclo.semanas ?? [])
    .filter((s) => s.numero <= SEMANAS_DE_CLASE)
    .flatMap((s) => Array.from({ length: 7 }, (_, i) => sumarDias(s.inicio, i)))
    .filter((fecha) => dias.has(new Date(`${fecha}T00:00:00Z`).getUTCDay()) && !asuetos.includes(fecha))
    .map((fecha) => ({ fecha, pasada: fecha < hoy, hoy: fecha === hoy }));
}

function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function ventanaAsistencia(inicio, ahora) {
  const transcurridos = ahora.getHours() * 60 + ahora.getMinutes() - minutos(inicio);
  if (transcurridos < 0) return null;
  if (transcurridos <= TOLERANCIA_MINUTOS) return { tipo: 'asistencia', texto: 'Asistencia', restan: TOLERANCIA_MINUTOS - transcurridos };
  if (transcurridos <= RETARDO_MINUTOS) return { tipo: 'retardo', texto: 'Retardo', restan: RETARDO_MINUTOS - transcurridos };
  return { tipo: 'cerrado', texto: 'Cerrado' };
}
