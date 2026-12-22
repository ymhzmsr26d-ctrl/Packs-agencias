export class ErrorUsuario extends Error { constructor(mensaje, estado = 400) { super(mensaje); this.estado = estado; } }

const DIA = 86_400_000;
export const esFecha = f => typeof f === 'string' && /^\d{4}-\d\d-\d\d$/.test(f) && !Number.isNaN(Date.parse(f)) && new Date(f).toISOString().slice(0, 10) === f;
export const sumarDias = (f, n) => new Date(Date.parse(f) + n * DIA).toISOString().slice(0, 10);
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
export const diaSemana = f => new Date(f).getUTCDay();
export const fechaEn = (ms, zona = 'Europe/Madrid') => new Date(ms).toLocaleDateString('sv-SE', { timeZone: zona });
export const fechaCorta = f => new Date(f).toLocaleDateString('es-ES', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
export const euros = n => `${Math.round(n).toLocaleString('es-ES')} €`;
export const sinAcentos = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function km([la1, lo1], [la2, lo2]) {
  const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
