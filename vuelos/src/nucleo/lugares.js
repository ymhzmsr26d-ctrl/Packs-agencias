import { sinAcentos } from './util.js';

// Catálogo de ciudades y aeropuertos. Un código puede ser de ciudad (LON) o de aeropuerto (LGW).
export class Lugares {
  constructor(lista) {
    this.indice = new Map();
    this.fichas = lista.map(l => ({ ...l, claves: [l.n, l.e, ...l.a.map(a => a[1])].filter(Boolean).map(sinAcentos), pais: sinAcentos(l.p) }));
    for (const l of this.fichas) for (const [c, n] of l.a) if (!this.indice.has(c)) this.indice.set(c, { codigo: c, nombre: l.a.length > 1 ? `${l.n} (${n})` : l.n, ciudad: l, aeropuertos: [c], esAeropuerto: true });
    for (const l of this.fichas) this.indice.set(l.c, { codigo: l.c, nombre: l.n, ciudad: l, aeropuertos: l.a.map(a => a[0]), esAeropuerto: false });
  }
  de(codigo) { return this.indice.get(codigo); }
  nombre(codigo) { return this.indice.get(codigo)?.nombre ?? codigo; }
  buscar(texto, max = 7) {
    const q = sinAcentos(String(texto).trim()).slice(0, 60); if (!q) return [];
    const Q = q.toUpperCase(), r = [];
    for (const l of this.fichas) {
      let p = 0;
      if (l.c === Q) p = 100;
      else if (l.a.some(a => a[0] === Q)) p = 95;
      else if (l.claves[0] === q || l.claves[1] === q) p = 90;
      else if (l.claves.slice(0, 2).some(k => k.startsWith(q))) p = 60;
      else if (l.claves.some(k => k.split(/[\s-]+/).some(w => w.startsWith(q)))) p = 40;
      else if (q.length > 3 && l.pais.startsWith(q)) p = 20;
      if (p) r.push([p + l.w * 8 + Math.min(l.a.length, 6) + (l.k === 'ES' ? 5 : 0), l]);
    }
    return r.sort((a, b) => b[0] - a[0]).slice(0, max).flatMap(([, l]) => [
      { codigo: l.c, nombre: l.n, pais: l.p, detalle: l.a.length > 1 ? 'Todos los aeropuertos' : l.a[0][0] },
      ...(l.a.length > 1 ? l.a.map(([c, n]) => ({ codigo: c, nombre: `${l.n} (${n})`, pais: l.p, detalle: c, hijo: true })) : []),
    ]).slice(0, max + 5);
  }
}
