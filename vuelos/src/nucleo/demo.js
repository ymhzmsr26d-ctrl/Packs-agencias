import { km } from './util.js';

// Precios inventados pero coherentes (distancia, día de la semana, antelación) para enseñar la aplicación sin clave.
const azar = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
// Aerolíneas ficticias: no se atribuyen precios inventados a compañías reales.
export const AEROLINEAS_DEMO = { X1: 'Nube Air', X2: 'Volanda', X3: 'Cielo Sur', X4: 'Norte Aéreo', X5: 'Brisa' };
const CORTAS = ['X1', 'X2', 'X3', 'X4'], LARGAS = ['X3', 'X4', 'X5'];
const DESTINOS = ['LON', 'PAR', 'ROM', 'BCN', 'MAD', 'LIS', 'OPO', 'AMS', 'BER', 'PRG', 'MAN', 'MIL', 'DUB', 'BRU', 'VIE', 'BUD', 'ATH', 'NAP', 'VCE', 'CPH', 'WAW', 'EDI', 'PMI', 'AGP', 'SVQ', 'VLC', 'TFS', 'RAK', 'IST', 'NYC', 'CAI', 'TYO', 'MEX', 'BUE'];

export class ProveedorDemo {
  constructor({ lugares, ahora = Date.now }) { this.lugares = lugares; this.ahora = ahora; this.descuentos = new Map(); this.demo = true; }
  rebajar(de, a, factor = .75) { const c = x => this.lugares.de(x).ciudad.c; for (const k of [`${c(de)}${c(a)}`, `${c(a)}${c(de)}`]) this.descuentos.set(k, (this.descuentos.get(k) ?? 1) * factor); }
  hora(dia, h, zona) {
    const des = new Intl.DateTimeFormat('en', { timeZone: zona, timeZoneName: 'longOffset' }).formatToParts(new Date(`${dia}T12:00Z`)).find(p => p.type === 'timeZoneName').value.slice(3) || '+00:00';
    return `${dia}T${h}:00${des}`;
  }
  vuelo(de, a, dia, i, directo) {
    const o = this.lugares.de(de), d = this.lugares.de(a), dist = km(o.ciudad.g, d.ciudad.g), k = `${o.ciudad.c}${d.ciudad.c}${dia}${i}`, larga = dist > 4200, s = azar(k);
    const desde = o.aeropuertos[Math.floor(azar(`${k}o`) * Math.min(3, o.aeropuertos.length))], hasta = d.aeropuertos[Math.floor(azar(`${k}d`) * Math.min(4, d.aeropuertos.length))];
    const escalas = directo ? 0 : (larga ? azar(`${k}e`) < .6 : azar(`${k}e`) < .22) ? 1 : 0;
    const semana = [1.3, 1, .84, .86, 1.02, 1.36, 1.12][new Date(dia).getUTCDay()], falta = (Date.parse(dia) - this.ahora()) / 86_400_000;
    const antelacion = falta < 7 ? 1.9 : falta < 21 ? 1.3 : falta > 150 ? 1.12 : 1;
    const precio = Math.max(14, Math.round((16 + dist * (larga ? .042 : .021)) * semana * antelacion * (.78 + s * .75 + i * .13) * (escalas ? .93 : 1) * (this.descuentos.get(`${o.ciudad.c}${d.ciudad.c}`) ?? 1)));
    const h = `${String(6 + Math.floor(azar(`${k}h`) * 16)).padStart(2, '0')}:${String(Math.floor(azar(`${k}m`) * 12) * 5).padStart(2, '0')}`, lista = larga ? LARGAS : CORTAS;
    return { precio, desde, hasta, sale: this.hora(dia, h, o.ciudad.z), regresa: null, escalas, escalasVuelta: 0, durIda: Math.round((35 + dist / 13 + escalas * 130) / 5) * 5, durVuelta: null, aerolinea: lista[Math.floor(azar(`${k}a`) * lista.length)], numero: String(1000 + Math.floor(azar(`${k}n`) * 8000)), url: null };
  }
  async billetes({ de, a, ida, vuelta, directo, unico }) {
    if (unico) { const c = this.lugares.de(de).ciudad.c; return DESTINOS.filter(x => x !== c && this.lugares.de(x)).map(x => { const l = Array.from({ length: 28 }, (_, i) => this.vuelo(de, x, `${ida}-${String(i + 1).padStart(2, '0')}`, 0, directo)).filter(v => Date.parse(v.sale) > this.ahora()); return l.sort((p, q) => p.precio - q.precio)[0]; }).filter(Boolean); }
    if (ida.length === 7) { const n = new Date(Date.UTC(+ida.slice(0, 4), +ida.slice(5), 0)).getUTCDate(); return Array.from({ length: n }, (_, i) => `${ida}-${String(i + 1).padStart(2, '0')}`).map(d => [0, 1, 2, 3, 4].map(i => this.vuelo(de, a, d, i, directo)).sort((p, q) => p.precio - q.precio)[0]); }
    const l = [0, 1, 2, 3, 4].map(i => this.vuelo(de, a, ida, i, directo));
    if (!vuelta) return l;
    return l.slice(0, 4).map((v, i) => { const r = this.vuelo(a, de, vuelta, i, directo); return { ...v, precio: Math.round((v.precio + r.precio) * (.94 + azar(`${ida}${vuelta}${i}`) * .2)), regresa: r.sale, escalasVuelta: r.escalas, durVuelta: r.durIda }; });
  }
}
