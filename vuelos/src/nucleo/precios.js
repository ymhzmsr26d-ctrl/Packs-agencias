import { ErrorUsuario, diasEntre, esFecha, fechaEn, sumarDias } from './util.js';

const MINUTO = 60_000, COMBINACIONES = 8;
const min = l => l.length ? Math.min(...l) : null;

// Un proveedor tiene un método: billetes({ de, a, ida, vuelta, directo, mercado, unico }) y devuelve
// [{ precio, desde, hasta, sale, regresa, escalas, escalasVuelta, durIda, durVuelta, aerolinea, numero, url }].
// `ida` y `vuelta` pueden ser un día (2027-01-10) o un mes (2027-01).
export class Buscador {
  constructor({ proveedor, almacen, lugares, ahora = Date.now, frescura = 30 * MINUTO }) { Object.assign(this, { proveedor, almacen, lugares, ahora, frescura }); this.enCurso = new Map(); }
  hoy() { return fechaEn(this.ahora()); }

  validar({ de, a, ida, vuelta, directo }) {
    const o = this.lugares.de(de), d = this.lugares.de(a);
    if (!o) throw new ErrorUsuario('Elige el origen de la lista.');
    if (!d) throw new ErrorUsuario('Elige el destino de la lista.');
    if (o.ciudad.c === d.ciudad.c) throw new ErrorUsuario('El origen y el destino son la misma ciudad.');
    if (!esFecha(ida) || ida < this.hoy()) throw new ErrorUsuario('Elige una fecha de ida a partir de hoy.');
    if (diasEntre(this.hoy(), ida) > 360) throw new ErrorUsuario('Solo hay precios para los próximos 12 meses.');
    if (vuelta && (!esFecha(vuelta) || vuelta < ida)) throw new ErrorUsuario('La vuelta tiene que ser igual o posterior a la ida.');
    if (vuelta && diasEntre(this.hoy(), vuelta) > 360) throw new ErrorUsuario('Solo hay precios para los próximos 12 meses.');
    return { de, a, ida, vuelta: vuelta || null, directo: !!directo };
  }

  // Todas las consultas pasan por aquí: caché corta y una sola petición aunque la pidan varias personas a la vez.
  async billetes(q, { fresco } = {}) {
    const id = JSON.stringify([q.de, q.a ?? '', q.ida, q.vuelta ?? '', !!q.directo, q.mercado ?? '', !!q.unico]), t = this.ahora();
    if (!fresco) { const c = this.almacen.uno('cache', { id }); if (c?.hasta > t) return JSON.parse(c.datos); }
    if (!this.enCurso.has(id)) this.enCurso.set(id, this.proveedor.billetes(q).then(r => { this.almacen.guardar('cache', { id, datos: JSON.stringify(r), hasta: t + this.frescura }); return r; }).finally(() => this.enCurso.delete(id)));
    return this.enCurso.get(id);
  }

  // Reúne varias consultas. Si falla alguna, sigue con las demás y lo dice; si fallan todas, da error.
  async reunir(consultas, opciones) {
    const r = await Promise.allSettled(consultas.map(q => this.billetes(q, opciones))), bien = r.filter(x => x.status === 'fulfilled');
    if (!bien.length) throw r[0].reason;
    return { lista: bien.flatMap(x => x.value), incompleto: bien.length < r.length };
  }

  variantes(q) {
    const o = this.lugares.de(q.de), d = this.lugares.de(q.a), v = [q, { ...q, mercado: 'es' }];
    if (!q.directo) v.push({ ...q, directo: true });
    // La fuente devuelve pocos billetes por consulta: preguntar por cada par de aeropuertos saca más.
    const pares = o.aeropuertos.flatMap(x => d.aeropuertos.map(y => [x, y]));
    if (pares.length > 1) for (const [x, y] of pares.slice(0, COMBINACIONES)) v.push({ ...q, de: x, a: y });
    return v;
  }

  // Quita repetidos (se queda el más barato) y lo que no cumple lo pedido.
  limpiar(lista, q) {
    const o = this.lugares.de(q.de), d = this.lugares.de(q.a), m = new Map();
    for (const b of lista) {
      if (!(b.precio > 0) || !b.sale?.startsWith(q.ida) || (q.vuelta && !b.regresa?.startsWith(q.vuelta))) continue;
      if (!o.aeropuertos.includes(b.desde) || !d.aeropuertos.includes(b.hasta)) continue;
      if (q.directo && (b.escalas || (q.vuelta && b.escalasVuelta))) continue;
      const k = [b.aerolinea, b.numero, b.sale, b.regresa].join();
      if (!m.has(k) || m.get(k).precio > b.precio) m.set(k, b);
    }
    return [...m.values()].sort((x, y) => x.precio - y.precio);
  }

  async vuelos(peticion, opciones) {
    const q = this.validar(peticion);
    const pedir = async p => { const r = await this.reunir(this.variantes(p), opciones); return { lista: this.limpiar(r.lista, p), incompleto: r.incompleto }; };
    if (!q.vuelta) { const r = await pedir(q); return { vuelos: r.lista.map(b => this.opcion([b])), incompleto: r.incompleto }; }
    // Ida y vuelta: además del billete conjunto, prueba a comprar dos billetes sueltos, que a menudo sale mejor.
    const partes = await Promise.allSettled([pedir(q), pedir({ ...q, vuelta: null }), pedir({ ...q, de: q.a, a: q.de, ida: q.vuelta, vuelta: null })]);
    if (partes.every(p => p.status === 'rejected')) throw partes[0].reason;
    const [juntos, idas, vueltas] = partes.map(p => p.value ?? { lista: [], incompleto: true });
    const sueltos = idas.lista.slice(0, 6).flatMap(i => vueltas.lista.slice(0, 6).filter(v => q.ida !== q.vuelta || Date.parse(v.sale) > Date.parse(i.sale) + ((i.durIda ?? 0) + 60) * MINUTO).map(v => this.opcion([i, v])));
    return { vuelos: [...juntos.lista.map(b => this.opcion([b])), ...sueltos].sort((x, y) => x.precio - y.precio).slice(0, 40), incompleto: juntos.incompleto || idas.incompleto || vueltas.incompleto };
  }

  opcion(billetes) {
    const tramo = (b, vuelta) => {
      const sale = vuelta ? b.regresa : b.sale, dur = vuelta ? b.durVuelta : b.durIda, hasta = vuelta ? b.desde : b.hasta;
      return { desde: vuelta ? b.hasta : b.desde, hasta, sale: sale.slice(0, 16), llega: this.llegada(sale, dur, hasta), minutos: dur || null, escalas: vuelta ? b.escalasVuelta : b.escalas, aerolinea: b.aerolinea, numero: vuelta ? null : b.numero };
    };
    const tramos = billetes.length === 2 ? billetes.map(b => tramo(b)) : billetes[0].regresa ? [tramo(billetes[0]), tramo(billetes[0], true)] : [tramo(billetes[0])];
    return { precio: billetes.reduce((s, b) => s + b.precio, 0), sueltos: billetes.length === 2, tramos, enlaces: billetes.map(b => ({ precio: b.precio, url: b.url })) };
  }
  llegada(sale, minutos, hasta) {
    const zona = this.lugares.de(hasta)?.ciudad.z;
    if (!minutos || !zona || !/(Z|[+-]\d\d:\d\d)$/.test(sale)) return null; // sin huso horario no se puede calcular: mejor no decirlo
    return new Date(Date.parse(sale) + minutos * MINUTO).toLocaleString('sv-SE', { timeZone: zona }).slice(0, 16).replace(' ', 'T');
  }

  // Lo más barato de cada día del mes, en billetes de solo ida.
  async mes(de, a, mes, directo, opciones) {
    const r = {};
    for (const b of await this.billetes({ de, a, ida: mes, vuelta: null, directo }, opciones)) { const d = b.sale.slice(0, 10); if (b.precio > 0 && !(r[d] <= b.precio)) r[d] = b.precio; }
    return r;
  }
  // Precio del viaje según el día de salida, manteniendo la duración. Sirve para el gráfico, los días cercanos y saber si el precio es bueno.
  async calendario(peticion) {
    const q = this.validar(peticion), n = q.vuelta ? diasEntre(q.ida, q.vuelta) : 0, hoy = this.hoy();
    const mes = q.ida.slice(0, 7), primero = `${mes}-01`, dias = [];
    for (let d = primero; d.startsWith(mes); d = sumarDias(d, 1)) dias.push(d);
    for (let i = 1; i <= 3; i++) { for (const d of [sumarDias(q.ida, -i), sumarDias(q.ida, i)]) if (!dias.includes(d)) dias.push(d); }
    const meses = l => [...new Set(l.map(d => d.slice(0, 7)))], unir = async (o, d, l) => Object.assign({}, ...await Promise.all(meses(l).map(m => this.mes(o, d, m, q.directo))));
    const [idas, vueltas] = await Promise.all([unir(q.de, q.a, dias), q.vuelta ? unir(q.a, q.de, dias.map(d => sumarDias(d, n))) : null]);
    return dias.sort().map(d => { const i = idas[d], v = vueltas ? vueltas[sumarDias(d, n)] : 0; return { dia: d, precio: d >= hoy && i && (v || !vueltas) ? i + v : null }; });
  }

  async explorar({ de, mes, directo }) {
    const o = this.lugares.de(de); if (!o) throw new ErrorUsuario('Elige el origen de la lista.');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes ?? '') || mes < this.hoy().slice(0, 7)) throw new ErrorUsuario('Elige un mes a partir de este.');
    const hoy = this.hoy(), m = new Map();
    for (const b of await this.billetes({ de, ida: mes, vuelta: null, directo: !!directo, unico: true })) {
      const l = this.lugares.de(b.hasta) ?? this.lugares.de(b.destino); if (!l || !(b.precio > 0) || b.sale.slice(0, 10) < hoy || l.ciudad.c === o.ciudad.c) continue;
      const x = m.get(l.ciudad.c); if (!x || x.precio > b.precio) m.set(l.ciudad.c, { codigo: l.ciudad.c, nombre: l.ciudad.n, pais: l.ciudad.p, precio: b.precio, dia: b.sale.slice(0, 10), escalas: b.escalas });
    }
    return [...m.values()].sort((x, y) => x.precio - y.precio);
  }
}

// ¿Es buen precio? Se compara con salir otro día del mismo mes. Con pocos días no se opina.
export function veredicto(precio, calendario, mes) {
  const l = calendario.filter(x => x.precio && x.dia.startsWith(mes)).map(x => x.precio);
  if (!precio || l.length < 8) return null;
  const caros = Math.round(100 * l.filter(x => x > precio).length / l.length);
  return { nivel: caros >= 70 ? 'bueno' : caros >= 35 ? 'normal' : 'caro', caros, minimo: min(l), dias: l.length };
}
