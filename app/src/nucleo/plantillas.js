// Mensajes que inicia la clínica. WhatsApp exige que estén aprobados como plantilla antes de usarlos:
// `npm run plantillas` los envía a revisión con estos mismos textos.
// Meta decide la categoría final; UTILITY es más barata que MARKETING.
export const PLANTILLAS = {
  confirmacion: {
    nombre: 'cita_confirmada', categoria: 'UTILITY',
    cuerpo: 'Hola {{1}}, tu cita en {{2}} está confirmada.\n\n{{3}}\n{{4}}\nDirección: {{5}}\nCódigo: {{6}}\n\nSi te surge algo, puedes cambiarla o cancelarla aquí mismo.',
    ejemplo: ['Marta', 'Clínica Nacarina', 'Limpieza facial profunda', 'martes 12 de enero a las 17:30', 'Calle Ejemplo 12, Valencia', 'K7PM2X9D'],
    botones: [['Cambiar cita', 'camb'], ['Cancelar cita', 'canc']],
  },
  recordatorio1: {
    nombre: 'cita_recordatorio', categoria: 'UTILITY',
    cuerpo: 'Hola {{1}}, te recordamos tu cita en {{2}}.\n\n{{3}}\n{{4}}\nDirección: {{5}}\n\n¿Nos confirmas que vienes?',
    ejemplo: ['Marta', 'Clínica Nacarina', 'Limpieza facial profunda', 'martes 12 de enero a las 17:30', 'Calle Ejemplo 12, Valencia'],
    botones: [['Sí, voy', 'conf'], ['Cambiar cita', 'camb'], ['No puedo ir', 'canc']],
  },
  recordatorio2: {
    nombre: 'cita_hoy', categoria: 'UTILITY',
    cuerpo: 'Hola {{1}}, nos vemos hoy a las {{2}} en {{3}}.\nDirección: {{4}}\n\nSi vas con retraso, respóndenos por aquí.',
    ejemplo: ['Marta', '17:30', 'Clínica Nacarina', 'Calle Ejemplo 12, Valencia'],
    botones: [],
  },
  resena: {
    // Mismo mensaje y mismo enlace para todo el mundo: Google prohíbe pedir reseñas solo a clientes contentos o dar algo a cambio.
    nombre: 'cita_resena', categoria: 'MARKETING',
    cuerpo: 'Hola {{1}}, gracias por tu visita a {{2}}. ¿Nos cuentas cómo te ha ido? Tu opinión, la que sea, ayuda a otras personas a decidir.\n\nSi hay algo que quieras comentarnos directamente, responde a este mensaje y te atendemos.',
    ejemplo: ['Marta', 'Clínica Nacarina'],
    botones: [], enlace: 'Dejar mi reseña',
  },
  espera: {
    nombre: 'hueco_libre', categoria: 'UTILITY',
    cuerpo: 'Hola {{1}}, se ha liberado un hueco en {{2}} para {{3}}: {{4}}. ¿Lo quieres? Se lo queda la primera persona que responda.',
    ejemplo: ['Marta', 'Clínica Nacarina', 'Limpieza facial profunda', 'martes 12 de enero a las 17:30'],
    botones: [['Lo quiero', 'esp'], ['No, gracias', 'noesp']],
  },
  leadNuevo: {
    nombre: 'solicitud_recibida', categoria: 'MARKETING',
    cuerpo: 'Hola {{1}}, soy el asistente de {{2}}. Hemos recibido tu solicitud sobre {{3}}. ¿Quieres que te enseñe los próximos huecos libres?',
    ejemplo: ['Marta', 'Clínica Nacarina', 'depilación láser'],
    botones: [['Ver huecos', 'reservar'], ['Tengo una duda', 'dudas'], ['Que me llamen', 'humano']],
  },
  leadSeguimiento: {
    nombre: 'solicitud_seguimiento', categoria: 'MARKETING',
    cuerpo: 'Hola {{1}}, ayer nos pediste información en {{2}}. Seguimos teniendo huecos esta semana, ¿te reservamos uno? Si prefieres que no te escribamos más, responde BAJA.',
    ejemplo: ['Marta', 'Clínica Nacarina'],
    botones: [['Ver huecos', 'reservar'], ['Tengo una duda', 'dudas']],
  },
  revision: {
    nombre: 'proxima_sesion', categoria: 'MARKETING',
    cuerpo: 'Hola {{1}}, ya toca tu próxima sesión de {{2}} en {{3}}. ¿Te buscamos hueco? Si prefieres que no te avisemos, responde BAJA.',
    ejemplo: ['Marta', 'depilación láser', 'Clínica Nacarina'],
    botones: [['Ver huecos', 'reservar']],
  },
};
export const rellenar = (cuerpo, vars) => cuerpo.replace(/\{\{(\d+)\}\}/g, (_, n) => vars[n - 1] ?? '');
