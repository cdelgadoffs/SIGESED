export const TOLERANCIA_MINUTOS = 15;
export const RETARDO_MINUTOS = 30;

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

export function inicioDeBloque(bloques, bloque) {
  let inicio = bloque.inicio;
  let previo = bloques.find((b) => b.fin === inicio);
  while (previo) {
    inicio = previo.inicio;
    previo = bloques.find((b) => b.fin === inicio);
  }
  return inicio;
}

export const TEXTO_SESION = {
  asistencia: 'Asistencia',
  retardo: 'Retardo',
  falta: 'Falta',
  denegada: 'Denegada por el docente',
  pendiente: 'Pendiente de confirmar',
  hoy: 'Hoy',
  futura: 'Por venir',
};

export const TEXTO_CONFIRMACION = {
  pendiente: 'Solicitud enviada: pendiente de que el docente la confirme.',
  confirmada: 'Asistencia confirmada por el docente.',
  denegada: 'El docente denegó tu asistencia.',
};
