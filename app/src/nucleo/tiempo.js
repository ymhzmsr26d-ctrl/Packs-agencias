// Fechas en la zona horaria de la clínica, con cambios de hora de verano incluidos.
export const MIN = 60_000;
export const HORA = 60 * MIN;
export const DIA = 24 * HORA;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const formatos = new Map();

function partes(ms, zona) {
  let f = formatos.get(zona);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    formatos.set(zona, f);
  }
  return Object.fromEntries(f.formatToParts(ms).map(p => [p.type, p.value]));
}
export function fechaDe(ms, zona) { const p = partes(ms, zona); return `${p.year}-${p.month}-${p.day}`; }
export function horaDe(ms, zona) { const p = partes(ms, zona); return `${p.hour}:${p.minute}`; }

/** 'YYYY-MM-DD' + 'HH:MM' en hora local de la clínica -> milisegundos UTC. */
export function aMs(fecha, hora, zona) {
  const objetivo = Date.parse(`${fecha}T${hora}:00Z`);
  let ms = objetivo;
  for (let i = 0; i < 2; i++) ms += objetivo - Date.parse(`${fechaDe(ms, zona)}T${horaDe(ms, zona)}:00Z`);
  return ms;
}
export function sumarDias(fecha, n) { return new Date(Date.parse(`${fecha}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10); }
export function diaSemana(fecha) { return new Date(`${fecha}T12:00:00Z`).getUTCDay(); }
export function esFecha(t) { return /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T12:00:00Z`)) && sumarDias(t, 0) === t; }
export function nombreDia(fecha) { return DIAS[diaSemana(fecha)]; }
export function fechaLarga(fecha) { const [, m, d] = fecha.split('-').map(Number); return `${nombreDia(fecha)} ${d} de ${MESES[m - 1]}`; }
export function fechaCorta(fecha) { const [, m, d] = fecha.split('-').map(Number); return `${nombreDia(fecha).slice(0, 3)} ${d} ${MESES[m - 1].slice(0, 3)}`; }
export function minutos(hora) { const [h, m] = hora.split(':').map(Number); return h * 60 + m; }

/** Entiende "hoy", "mañana", "el jueves", "23/12", "23 de diciembre". Recibe texto ya sin tildes. */
export function leerFecha(texto, hoy) {
  const t = texto.replace(/(por|de|a) la manana/g, ' ');
  if (/\bpasado manana\b/.test(t)) return sumarDias(hoy, 2);
  if (/\bmanana\b/.test(t)) return sumarDias(hoy, 1);
  if (/\bhoy\b/.test(t)) return hoy;
  const mes = MESES.findIndex(m => new RegExp(`\\b${m}\\b`).test(t));
  const conMes = t.match(/\b(\d{1,2}) de [a-z]+/), barra = t.match(/\b(\d{1,2})[/-](\d{1,2})\b/);
  let d, m;
  if (conMes && mes >= 0) { d = +conMes[1]; m = mes + 1; } else if (barra) { d = +barra[1]; m = +barra[2]; }
  if (d) {
    for (const a of [+hoy.slice(0, 4), +hoy.slice(0, 4) + 1]) {
      const f = `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (esFecha(f) && f >= hoy) return f;
    }
    return null;
  }
  const i = DIAS.findIndex(n => new RegExp(`\\b${n.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}\\b`).test(t));
  if (i >= 0) return sumarDias(hoy, ((i - diaSemana(hoy) + 7) % 7) || 7);
  return null;
}
