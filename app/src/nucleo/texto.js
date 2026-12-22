export const normalizar = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export const limpiar = (t, max) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const euros = n => n === 0 ? 'Gratis' : `${n} €`;

/** Devuelve el teléfono en formato internacional sin "+", o null si no puede recibir WhatsApp. */
export function leerTelefono(t) {
  let d = String(t ?? '').replace(/[^\d+]/g, '');
  const internacional = d.startsWith('+') || d.startsWith('00');
  d = d.replace(/^\+|^00/, '').replace(/\+/g, '');
  if (!internacional && /^[67]\d{8}$/.test(d)) return `34${d}`;
  if (/^34[67]\d{8}$/.test(d)) return d;
  if (d.startsWith('34')) return null;
  return internacional && /^[1-9]\d{7,14}$/.test(d) ? d : null;
}
export const telefonoBonito = t => /^34\d{9}$/.test(t) ? `${t.slice(2, 5)} ${t.slice(5, 7)} ${t.slice(7, 9)} ${t.slice(9)}` : t ? `+${t}` : '';
