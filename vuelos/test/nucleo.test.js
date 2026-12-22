import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vigilante, evaluar, rutaDe } from '../src/nucleo/alertas.js';
import { Memoria } from '../src/nucleo/almacen.js';
import { crearApi } from '../src/nucleo/api.js';
import { ProveedorDemo } from '../src/nucleo/demo.js';
import { GUIAS } from '../src/nucleo/guias.js';
import { idSitio, planificar } from '../src/nucleo/itinerario.js';
import { Lugares } from '../src/nucleo/lugares.js';
import { Buscador, veredicto } from '../src/nucleo/precios.js';
import { diaSemana } from '../src/nucleo/util.js';

const lugares = new Lugares(JSON.parse(readFileSync(new URL('../catalogo/lugares.json', import.meta.url), 'utf8')));
const AHORA = Date.parse('2027-01-05T10:00:00Z'), mudo = { error() {} };
let n = 0; const nuevoId = () => `id${++n}`;
const billete = (x = {}) => ({ precio: 50, desde: 'LGW', hasta: 'MAN', sale: '2027-02-12T08:00:00+00:00', regresa: null, escalas: 0, escalasVuelta: 0, durIda: 70, durVuelta: null, aerolinea: 'BA', numero: '1', url: 'https://www.aviasales.com/x', ...x });
const montar = responder => { const almacen = new Memoria(), llamadas = [], buscador = new Buscador({ almacen, lugares, ahora: () => AHORA, proveedor: { billetes: async q => { llamadas.push(q); return responder(q); } } }); return { almacen, buscador, llamadas }; };

test('busca ciudades sin acentos, por código y por aeropuerto', () => {
  assert.equal(lugares.buscar('londres')[0].codigo, 'LON'); assert.equal(lugares.buscar('madr')[0].codigo, 'MAD'); assert.equal(lugares.buscar('malaga')[0].codigo, 'AGP');
  assert.equal(lugares.buscar('manchester')[0].codigo, 'MAN'); assert.equal(lugares.buscar('new york')[0].codigo, 'NYC'); assert.ok(lugares.buscar('londres').some(x => x.codigo === 'STN')); assert.deepEqual(lugares.buscar('  '), []);
});

test('pregunta por todos los aeropuertos, quita repetidos y se queda el más barato', async () => {
  const { buscador, llamadas } = montar(q => q.de === 'STN' ? [billete({ desde: 'STN', precio: 31, numero: '9' })] : [billete(), billete({ precio: 45 })]);
  const r = await buscador.vuelos({ de: 'LON', a: 'MAN', ida: '2027-02-12' });
  assert.deepEqual(r.vuelos.map(v => v.precio), [31, 45]); assert.ok(llamadas.some(q => q.de === 'LHR'));
});
test('descarta otra fecha, otro aeropuerto y escalas si se piden directos', async () => {
  const { buscador } = montar(() => [billete({ sale: '2027-02-13T08:00:00+00:00', precio: 1 }), billete({ desde: 'LHR', precio: 2 }), billete({ escalas: 1, precio: 3 }), billete({ precio: 60 })]);
  assert.deepEqual((await buscador.vuelos({ de: 'LGW', a: 'MAN', ida: '2027-02-12', directo: true })).vuelos.map(v => v.precio), [60]);
});
test('compara el billete de ida y vuelta con dos sueltos', async () => {
  const { buscador } = montar(q => q.vuelta ? [billete({ precio: 120, regresa: '2027-02-15T18:00:00+00:00', durVuelta: 70 })] : q.ida === '2027-02-12' ? [billete({ precio: 40 })] : [billete({ precio: 35, desde: 'MAN', hasta: 'LGW', sale: '2027-02-15T18:00:00+00:00' })]);
  const r = await buscador.vuelos({ de: 'LON', a: 'MAN', ida: '2027-02-12', vuelta: '2027-02-15' });
  assert.equal(r.vuelos[0].precio, 75); assert.equal(r.vuelos[0].sueltos, true); assert.equal(r.vuelos[0].enlaces.length, 2); assert.equal(r.vuelos[1].precio, 120); assert.equal(r.vuelos[1].tramos.length, 2);
});
test('en el mismo día no combina una vuelta que sale antes de llegar', async () => {
  const { buscador } = montar(q => q.vuelta ? [] : q.a === 'MAN' || q.de === 'LON' ? [billete({ sale: '2027-02-12T12:00:00+00:00' })] : [billete({ desde: 'MAN', hasta: 'LGW', sale: '2027-02-12T09:00:00+00:00', numero: '2' }), billete({ desde: 'MAN', hasta: 'LGW', sale: '2027-02-12T19:00:00+00:00', numero: '3' })]);
  assert.deepEqual((await buscador.vuelos({ de: 'LGW', a: 'MAN', ida: '2027-02-12', vuelta: '2027-02-12' })).vuelos.map(v => v.tramos[1].sale), ['2027-02-12T19:00']);
});
test('si falla una parte sigue y lo dice; si falla todo, da error', async () => {
  const a = montar(q => { if (q.mercado) throw new Error('x'); return [billete()]; }); const r = await a.buscador.vuelos({ de: 'LON', a: 'MAN', ida: '2027-02-12' }); assert.equal(r.incompleto, true); assert.equal(r.vuelos.length, 1);
  const b = montar(() => { throw new Error('caído'); }); await assert.rejects(b.buscador.vuelos({ de: 'LON', a: 'MAN', ida: '2027-02-12' }), /caído/);
});
test('la caché evita repetir consultas y «fresco» se la salta', async () => {
  const { buscador, llamadas } = montar(() => [billete()]), q = { de: 'LGW', a: 'MAN', ida: '2027-02-12' };
  await buscador.vuelos(q); const k = llamadas.length; await buscador.vuelos(q); assert.equal(llamadas.length, k); await buscador.vuelos(q, { fresco: true }); assert.equal(llamadas.length, 2 * k);
});
test('valida lo que se pide', async () => {
  const { buscador } = montar(() => []);
  for (const q of [{ de: 'XXX', a: 'MAN', ida: '2027-02-12' }, { de: 'LGW', a: 'LON', ida: '2027-02-12' }, { de: 'LON', a: 'MAN', ida: '2027-01-04' }, { de: 'LON', a: 'MAN', ida: '2027-02-30' }, { de: 'LON', a: 'MAN', ida: '2027-02-12', vuelta: '2027-02-11' }, { de: 'LON', a: 'MAN', ida: '2028-06-01' }]) await assert.rejects(buscador.vuelos(q), { name: 'Error', estado: 400 });
});
test('calcula la hora local de llegada', async () => {
  const { buscador } = montar(() => [billete({ desde: 'MAD', hasta: 'JFK', sale: '2027-02-12T17:00:00+01:00', durIda: 510 })]);
  assert.equal((await buscador.vuelos({ de: 'MAD', a: 'NYC', ida: '2027-02-12' })).vuelos[0].tramos[0].llega, '2027-02-12T19:30');
});
test('el calendario suma ida y vuelta y no opina con pocos datos', async () => {
  const { buscador } = montar(q => q.de === 'LON' ? [billete({ precio: 30, sale: '2027-02-10T08:00:00Z' }), billete({ precio: 20, sale: '2027-02-10T09:00:00Z' })] : [billete({ precio: 15, sale: '2027-02-13T08:00:00Z' })]);
  const c = await buscador.calendario({ de: 'LON', a: 'MAN', ida: '2027-02-12', vuelta: '2027-02-15' }); assert.equal(c.find(x => x.dia === '2027-02-10').precio, 35); assert.equal(c.find(x => x.dia === '2027-02-11').precio, null);
  assert.equal(veredicto(35, c, '2027-02'), null);
  const l = Array.from({ length: 10 }, (_, i) => ({ dia: `2027-02-${10 + i}`, precio: 10 * (i + 1) })); assert.equal(veredicto(10, l, '2027-02').nivel, 'bueno'); assert.equal(veredicto(100, l, '2027-02').nivel, 'caro');
});

test('avisa por bajada, una sola vez, y otra vez si vuelve a bajar', () => {
  let f = { bajada: 10, tope: null, referencia: 100, inicial: 100, minimo: 100, bajoTope: 0 }; const paso = p => { const r = evaluar(f, p); f = { ...f, ...r.cambios }; return r.motivo; };
  assert.equal(paso(91), null); assert.equal(paso(90), 'bajada'); assert.equal(paso(90), null); assert.equal(paso(130), null); assert.equal(paso(85), null); assert.equal(paso(79), 'bajada'); assert.equal(f.inicial, 100); assert.equal(f.minimo, 79);
});
test('avisa al bajar del tope y se rearma si vuelve a subir', () => {
  let f = { bajada: null, tope: 60, referencia: 80, bajoTope: 0 }; const paso = p => { const r = evaluar(f, p); f = { ...f, ...r.cambios }; return r.motivo; };
  assert.equal(paso(61), null); assert.equal(paso(60), 'tope'); assert.equal(paso(50), null); assert.equal(paso(70), null); assert.equal(paso(59), 'tope');
});
test('sin precio inicial, el primero que aparece es la referencia', () => { const r = evaluar({ bajada: 10, tope: null, referencia: null, bajoTope: 0 }, 70); assert.equal(r.motivo, null); assert.equal(r.cambios.referencia, 70); });

function conApi(precio) {
  const e = { precio }, m = montar(() => [billete({ precio: e.precio })]), enviados = [];
  const vigilante = new Vigilante({ ...m, lugares, ahora: () => AHORA, nuevoId, registro: mudo, enviar: async a => { enviados.push(a); } });
  return { ...m, e, enviados, vigilante, api: crearApi({ ...m, lugares, vigilante, nuevoId, ahora: () => AHORA }) };
}
const LM = { de: 'LON', a: 'MAN', ida: '2027-02-12' };
test('favorito completo: guardar, bajar, avisar y no repetir', async () => {
  const x = conApi(50), pide = (metodo, ruta, cuerpo, usuario = 'ana') => x.api.manejar({ metodo, ruta, cuerpo, usuario });
  const f = await pide('POST', '/favoritos', { ...LM, bajada: 10 }); await pide('POST', '/favoritos', { ...LM, tope: 40 }, 'luis');
  await assert.rejects(pide('POST', '/favoritos', { ...LM, bajada: 10 }), /Ya sigues/); await assert.rejects(pide('POST', '/favoritos', { ...LM, directo: true }), /al menos una/);
  x.e.precio = 38; const antes = x.llamadas.length; assert.deepEqual(await x.vigilante.revisar(), { rutas: 1, avisos: 2, fallos: 0 }); assert.equal((await x.vigilante.revisar()).avisos, 0); assert.ok(x.llamadas.length > antes);
  assert.match(x.enviados[0].titulo, /Londres → Mánchester baja 12 €/); assert.match(x.enviados[1].texto, /por debajo de tus 40 €/); assert.match(x.enviados[0].url, /^\/\?v=vuelos&de=LON&a=MAN/);
  assert.equal((await pide('GET', '/avisos')).length, 1); await pide('POST', '/avisos/leidos'); assert.equal((await pide('GET', '/estado')).sinLeer, 0);
  await assert.rejects(pide('DELETE', `/favoritos/${f.id}`, {}, 'luis'), { estado: 404 }); await assert.rejects(pide('PATCH', `/favoritos/${f.id}`, { bajada: 5 }, 'luis'), { estado: 404 });
  assert.equal((await pide('PATCH', `/favoritos/${f.id}`, { tope: 30 })).tope, 30); await pide('DELETE', '/datos'); assert.equal((await pide('GET', '/favoritos')).length, 0); assert.equal((await pide('GET', '/favoritos', {}, 'luis')).length, 1);
});
test('un fallo en un viaje no impide revisar los demás, y los pasados no se consultan', async () => {
  const x = conApi(50); for (const [id, f] of [['1', { ...LM, a: 'EDI' }], ['2', LM], ['3', { ...LM, ida: '2027-01-02' }], ['4', { ...LM, ida: '2026-12-01' }]]) x.almacen.guardar('favoritos', { id, usuario: 'u', ruta: rutaDe(f), vuelta: null, directo: 0, bajada: 10, tope: null, referencia: 90, creado: 0, ...f });
  const orig = x.buscador.proveedor.billetes; x.buscador.proveedor.billetes = q => q.a === 'EDI' ? Promise.reject(new Error('x')) : orig(q);
  assert.deepEqual(await x.vigilante.revisar(), { rutas: 1, avisos: 1, fallos: 1 }); assert.ok(x.almacen.uno('favoritos', { id: '3' })); assert.equal(x.almacen.uno('favoritos', { id: '4' }), undefined);
});
test('sin modo demo no se puede simular una bajada', async () => { const x = conApi(50), f = await x.api.manejar({ metodo: 'POST', ruta: '/favoritos', cuerpo: { ...LM, bajada: 10 }, usuario: 'u' }); await assert.rejects(x.api.manejar({ metodo: 'POST', ruta: `/demo/bajar/${f.id}`, usuario: 'u' }), { estado: 404 }); });
test('en modo demo, simular una bajada acaba avisando', async () => {
  const almacen = new Memoria(), p = new ProveedorDemo({ lugares, ahora: () => AHORA }), buscador = new Buscador({ proveedor: p, almacen, lugares, ahora: () => AHORA }), vigilante = new Vigilante({ buscador, almacen, lugares, nuevoId, ahora: () => AHORA }), api = crearApi({ buscador, almacen, lugares, vigilante, nuevoId, demo: p, ahora: () => AHORA });
  const f = await api.manejar({ metodo: 'POST', ruta: '/favoritos', cuerpo: { de: 'MAD', a: 'NYC', ida: '2027-03-12', vuelta: '2027-03-19', bajada: 10 }, usuario: 'u' }); await api.manejar({ metodo: 'POST', ruta: `/demo/bajar/${f.id}`, usuario: 'u' });
  assert.equal(almacen.todos('avisos').length, 1); assert.ok((await api.manejar({ metodo: 'GET', ruta: '/explorar', consulta: { de: 'MAD', mes: '2027-03' } })).destinos.length > 20);
});

test('todas las guías dan planes coherentes con cualquier combinación', () => {
  for (const [ciudad, g] of Object.entries(GUIAS)) {
    const ids = g.sitios.map(s => idSitio(s[0])), cierre = new Map(g.sitios.map(s => [idSitio(s[0]), s[7]])), noche = new Set(g.sitios.filter(s => s[6] === 'n').map(s => idSitio(s[0]))); assert.equal(new Set(ids).size, ids.length, ciudad); assert.ok(lugares.de(ciudad));
    for (let dias = 1; dias <= 7; dias++) for (const ritmo of ['tranquilo', 'normal', 'intenso']) for (const llegada of ['manana', 'tarde', 'noche']) for (const salida of ['manana', 'tarde', 'noche']) {
      const r = planificar({ ciudad, dias, desde: '2027-02-12', ritmo, llegada, salida }), vistos = new Set(); assert.equal(r.dias.length, dias);
      for (const d of r.dias) { let antes = '00:00'; for (const p of d.pasos) { const donde = `${ciudad} ${dias} ${ritmo} ${llegada} ${salida} ${d.fecha} ${p.nombre}`; assert.ok(p.hora >= antes, `${donde}: hora`); antes = p.hora; if (p.tipo === 'comida') continue; assert.ok(!vistos.has(p.id), `${donde}: repetido`); vistos.add(p.id); assert.ok(!cierre.get(p.id).includes(diaSemana(d.fecha)), `${donde}: cerrado`); if (!noche.has(p.id)) assert.ok(p.hora < '20:00', `${donde}: ${p.hora}`); } }
      if (llegada === 'noche') assert.equal(r.dias[0].pasos.length, 0);
      if (salida === 'manana' && dias > 1) assert.equal(r.dias.at(-1).pasos.length, 0);
    }
  }
});
test('quitar un sitio lo saca del plan y datos no válidos dan error', () => {
  assert.ok(!JSON.stringify(planificar({ ciudad: 'LON', dias: 3, sin: ['museo-britanico'] })).includes('Museo Británico')); for (const q of [{ ciudad: 'XXX', dias: 3 }, { ciudad: 'LON', dias: 0 }, { ciudad: 'LON', dias: 8 }, { ciudad: 'LON', dias: 2, desde: 'x' }]) assert.throws(() => planificar(q), { name: 'Error' });
});
