const fecha = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const t = x => String(x).replace(/[\\;,]/g, c => `\\${c}`).replace(/\r?\n/g, '\\n');
// El formato iCalendar limita cada línea a 75 bytes.
const doblar = l => { const r = []; let a = ''; for (const c of l) { if (Buffer.byteLength(a + c) > (r.length ? 74 : 75)) { r.push(a); a = ''; } a += c; } r.push(a); return r.join('\r\n '); };
export function calendario(s, citas, interno = false) {
  const { cfg } = s, l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//pack-clinicas//ES', 'CALSCALE:GREGORIAN'];
  for (const c of citas) {
    const n = s.tratamiento(c.tratamiento)?.nombre ?? 'Cita';
    l.push('BEGIN:VEVENT', `UID:${c.id}@${cfg.id}`, `DTSTAMP:${fecha(c.creada)}`, `DTSTART:${fecha(c.inicio)}`, `DTEND:${fecha(c.fin)}`, `SUMMARY:${t(interno ? `${c.nombre} · ${n} (${s.profesional(c.profesional)?.nombre ?? ''})` : `${n} en ${cfg.nombre}`)}`, `LOCATION:${t(cfg.direccion ?? '')}`, 'END:VEVENT');
  }
  return [...l, 'END:VCALENDAR', ''].map(doblar).join('\r\n');
}
