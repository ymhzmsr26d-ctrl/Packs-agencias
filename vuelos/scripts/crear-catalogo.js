// Genera catalogo/lugares.json (ciudades con aeropuerto comercial) y catalogo/aerolineas.json.
// Fuentes: api.travelpayouts.com/data (nombres en español) y OurAirports (dominio público: tamaño y si hay vuelos regulares).
// Uso: node scripts/crear-catalogo.js
import { writeFileSync } from 'node:fs';

const TP = 'https://api.travelpayouts.com/data/';
const json = async r => { const x = await fetch(TP + r); if (!x.ok) throw new Error(`${r}: HTTP ${x.status}`); return x.json(); };
const csv = async u => {
  const t = await (await fetch(u)).text(), filas = []; let f = [''], q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f[f.length - 1] += '"'; i++; } else q = false; } else f[f.length - 1] += c; }
    else if (c === '"') q = true; else if (c === ',') f.push(''); else if (c === '\n') { filas.push(f); f = ['']; } else if (c !== '\r') f[f.length - 1] += c;
  }
  const [cab, ...r] = filas; return r.map(x => Object.fromEntries(cab.map((k, i) => [k, x[i]])));
};

const [ciudades, aeropuertos, paises, aerolineas, oa] = await Promise.all([json('es/cities.json'), json('es/airports.json'), json('es/countries.json'), json('en/airlines.json'), csv('https://davidmegginson.github.io/ourairports-data/airports.csv')]);
const pais = Object.fromEntries(paises.map(p => [p.code, p.name ?? p.name_translations?.en]));
const oficial = new Map(oa.filter(a => a.iata_code && a.scheduled_service === 'yes').map(a => [a.iata_code, a]));
const porCiudad = Map.groupBy(aeropuertos.filter(a => a.iata_type === 'airport' && a.flightable && oficial.has(a.code)), a => a.city_code);
const peso = c => ({ large_airport: 3, medium_airport: 2 })[oficial.get(c)?.type] ?? 1;

// «Ciudad de Madrid» → «Madrid», pero «Ciudad de México» se queda como está.
const CORREGIDOS = { Buda: 'Budapest' }; // errores de la fuente
const limpio = (n, k) => CORREGIDOS[n] ?? (k === 'ES' ? n.replace(/^Ciudad de /, '') : n);

const lugares = [];
for (const c of ciudades) {
  const aps = porCiudad.get(c.code); if (!aps) continue;
  aps.sort((a, b) => peso(b.code) - peso(a.code) || a.code.localeCompare(b.code));
  const en = c.name_translations?.en ?? c.name;
  lugares.push({
    c: c.code, n: limpio(c.name ?? en, c.country_code), ...(en && en !== c.name ? { e: en } : {}), p: pais[c.country_code] ?? c.country_code, k: c.country_code,
    g: [+c.coordinates.lat.toFixed(2), +c.coordinates.lon.toFixed(2)], w: Math.max(...aps.map(a => peso(a.code))), z: c.time_zone,
    a: aps.map(a => [a.code, a.name ?? a.name_translations?.en ?? a.code]),
  });
}
lugares.sort((a, b) => b.w - a.w || a.n.localeCompare(b.n));
const nombres = Object.fromEntries(aerolineas.filter(a => /^[A-Z0-9]{2}$/.test(a.code)).map(a => [a.code, a.name ?? a.name_translations?.en]).filter(x => x[1]).sort());
const url = f => new URL(`../catalogo/${f}`, import.meta.url);
writeFileSync(url('lugares.json'), `[\n${lugares.map(l => JSON.stringify(l)).join(',\n')}\n]\n`);
writeFileSync(url('aerolineas.json'), `${JSON.stringify(nombres, null, 0)}\n`);
console.log(`${lugares.length} ciudades, ${Object.keys(nombres).length} aerolíneas`);
