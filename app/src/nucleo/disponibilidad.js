import { MIN, HORA, aMs, diaSemana, fechaDe, horaDe, minutos, sumarDias } from './tiempo.js';

const tramos = (cfg, prof, fecha) => cfg.cerrado.includes(fecha) ? [] : ((prof.horario ?? cfg.horario)[diaSemana(fecha)] ?? []);

/**
 * Huecos reales de un día. `ocupado` son citas y bloqueos: {profesional, inicio, fin}.
 * Un bloqueo con profesional '' afecta a toda la clínica.
 */
export function huecosDelDia(cfg, { tratamiento, fecha, ocupado, ahora }) {
  const z = cfg.zonaHoraria, hoy = fechaDe(ahora, z);
  if (fecha < hoy || fecha > sumarDias(hoy, cfg.reservas.diasVista)) return [];
  const minimo = ahora + cfg.reservas.antelacionMinHoras * HORA;
  const dura = tratamiento.duracion * MIN, limpieza = (tratamiento.limpieza ?? 0) * MIN;
  const carga = p => ocupado.filter(o => o.profesional === p.id).length;
  const profesionales = cfg.profesionales.filter(p => p.tratamientos.includes(tratamiento.id)).sort((a, b) => carga(a) - carga(b));
  const salida = new Map();
  for (const p of profesionales) {
    for (const t of tramos(cfg, p, fecha)) {
      const [de, a] = t.split('-').map(minutos);
      for (let m = de; m + tratamiento.duracion <= a; m += cfg.reservas.pasoMinutos) {
        const hora = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        if (salida.has(hora)) continue;
        const inicio = aMs(fecha, hora, z), fin = inicio + dura;
        if (inicio < minimo) continue;
        const choca = ocupado.some(o => (o.profesional === p.id || o.profesional === '') && o.inicio < fin + limpieza && o.fin > inicio);
        if (!choca) salida.set(hora, { hora, inicio, fin, ocupadoHasta: fin + limpieza, profesional: p.id });
      }
    }
  }
  return [...salida.values()].sort((a, b) => a.inicio - b.inicio);
}

export function estaAbierto(cfg, ms) {
  const fecha = fechaDe(ms, cfg.zonaHoraria), m = minutos(horaDe(ms, cfg.zonaHoraria));
  if (cfg.cerrado.includes(fecha)) return false;
  return (cfg.horario[diaSemana(fecha)] ?? []).some(t => { const [a, b] = t.split('-').map(minutos); return m >= a && m < b; });
}
