// Validación de la ficha de cada clínica: mejor fallar al arrancar que con un paciente delante.
export function validarConfig(c) {
  const e = [];
  const req = (v, n) => { if (v === undefined || v === null || v === '') e.push(`falta "${n}"`); };
  for (const k of ['id', 'nombre', 'zonaHoraria', 'telefono', 'horario', 'profesionales', 'tratamientos', 'legal']) req(c[k], k);
  if (e.length) throw new Error(`Configuración no válida: ${e.join('; ')}`);
  try { new Intl.DateTimeFormat('es', { timeZone: c.zonaHoraria }); } catch { e.push(`zona horaria desconocida: ${c.zonaHoraria}`); }
  if (!c.demo && JSON.stringify(c).includes('PENDIENTE')) e.push('quedan campos PENDIENTE por rellenar');
  if (c.enlaceResena?.includes('TU_PLACE_ID') && !c.demo) e.push('enlaceResena sigue siendo el de ejemplo');
  const tramos = (h, donde) => {
    for (const [dia, lista] of Object.entries(h)) {
      if (!/^[0-6]$/.test(dia)) e.push(`${donde}: el día "${dia}" debe ir de 0 (domingo) a 6 (sábado)`);
      for (const t of lista) if (!/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(t) || t.slice(0, 5) >= t.slice(6)) e.push(`${donde}: tramo no válido "${t}"`);
    }
  };
  tramos(c.horario, 'horario');
  const ids = new Set();
  for (const t of c.tratamientos) {
    if (!/^[a-z0-9-]+$/.test(t.id ?? '')) e.push(`tratamiento con id no válido: "${t.id}"`);
    if (ids.has(t.id)) e.push(`tratamiento repetido: ${t.id}`);
    ids.add(t.id);
    if (!(t.duracion > 0)) e.push(`${t.id}: falta la duración en minutos`);
    if (!c.profesionales.some(p => p.tratamientos.includes(t.id))) e.push(`${t.id}: ningún profesional lo realiza`);
  }
  for (const p of c.profesionales) {
    for (const t of p.tratamientos) if (!ids.has(t)) e.push(`${p.nombre}: tratamiento inexistente "${t}"`);
    if (p.horario) tramos(p.horario, p.nombre);
  }
  if (e.length) throw new Error(`Configuración no válida:\n- ${e.join('\n- ')}`);
  return {
    ...c,
    reservas: { pasoMinutos: 30, antelacionMinHoras: 2, diasVista: 45, maxCitasActivas: 3, ...c.reservas },
    mensajes: { horaDesde: '08:00', horaHasta: '21:30', recordatorio1Horas: 24, recordatorio2Horas: 2, resenaHoras: 2, resenaCadaDias: 90, seguimientoLeadHoras: 24, ...c.mensajes },
    retencionMeses: c.retencionMeses ?? 24,
    cerrado: c.cerrado ?? [], preguntas: c.preguntas ?? [],
  };
}
