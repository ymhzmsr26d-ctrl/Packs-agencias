import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarConfig } from '../src/nucleo/config.js';
import { Memoria } from '../src/nucleo/almacen.js';
import { Sqlite } from '../src/servidor/sqlite.js';
import { Servicio } from '../src/nucleo/servicio.js';
import { Chatbot } from '../src/nucleo/chatbot.js';
import { Planificador } from '../src/servidor/planificador.js';
import { aMs, fechaDe, horaDe, leerFecha, HORA, DIA } from '../src/nucleo/tiempo.js';
import { leerTelefono } from '../src/nucleo/texto.js';

const base = JSON.parse(readFileSync(new URL('../clientes/demo-nacarina.json', import.meta.url)));
const Z = 'Europe/Madrid', en = (f, h) => aMs(f, h, Z);
export function montar(almacen = new Memoria(), cambios = {}) {
  const r = { t: en('2027-01-11', '09:00') };                       // lunes
  const s = new Servicio({ cfg: validarConfig({ ...structuredClone(base), ...cambios }), almacen, ahora: () => r.t });
  const enviados = [], wa = { plantilla: async m => { if (wa.falla) throw wa.falla; enviados.push(m); return `x${enviados.length}`; } };
  const p = new Planificador({ servicio: s, whatsapp: wa, registro: { error() {} } });
  return { r, s, enviados, wa, p, bot: new Chatbot(s), hasta: async ms => { for (; r.t < ms; r.t = Math.min(ms, r.t + 10 * 60_000)) await p.pasada(); await p.pasada(); } };
}
const cita = (x, d = {}) => x.s.reservar({ tratamiento: 'limpieza-facial', inicio: en('2027-01-13', '17:00'), nombre: 'Marta Ruiz', telefono: '612345678', ...d });
const tipos = x => x.enviados.map(m => m.tipo);

test('horas locales correctas a ambos lados del cambio de hora', () => {
  assert.equal(new Date(en('2027-03-27', '10:00')).toISOString(), '2027-03-27T09:00:00.000Z');
  assert.equal(new Date(en('2027-03-28', '10:00')).toISOString(), '2027-03-28T08:00:00.000Z');
  assert.equal(horaDe(en('2027-10-31', '10:00'), Z), '10:00');
});
test('entiende fechas escritas', () => {
  const l = t => leerFecha(t, '2027-01-11');
  assert.deepEqual([l('manana'), l('manana por la manana'), l('por la manana'), l('el jueves'), l('el lunes'), l('14/1'), l('3 de enero'), l('31/2')], ['2027-01-12', '2027-01-12', null, '2027-01-14', '2027-01-18', '2027-01-14', '2028-01-03', null]);
});
test('teléfonos: móviles sí, fijos no', () => {
  assert.deepEqual(['612 34 56 78', '+34 612345678', '0034612345678', '963111222', '123', '+33612345678'].map(leerTelefono), ['34612345678', '34612345678', '34612345678', null, null, '33612345678']);
});

for (const [nombre, crear] of [['memoria', () => new Memoria()], ['sqlite', () => new Sqlite(':memory:')]]) {
  test(`${nombre}: ciclo completo de una cita, en orden y a su hora`, async () => {
    const x = montar(crear()), c = cita(x);
    await x.hasta(en('2027-01-15', '12:00'));
    assert.deepEqual(tipos(x), ['confirmacion', 'recordatorio1', 'recordatorio2', 'resena']);
    const m = Object.fromEntries(x.s.bd.todos('mensajes', { ref: c.id }).map(q => [q.tipo, q.enviarEn]));
    assert.equal(m.recordatorio1, c.inicio - 24 * HORA);
    assert.equal(m.recordatorio2, c.inicio - 2 * HORA);
    assert.equal(m.resena, c.fin + 2 * HORA);                        // 2 h después de TERMINAR
  });
  test(`${nombre}: no se vende dos veces el mismo hueco`, () => {
    const x = montar(crear()); cita(x);
    assert.throws(() => cita(x, { telefono: '622222222' }), { codigo: 'ocupado' });
    assert.throws(() => cita(x, { telefono: '622222222', inicio: en('2027-01-13', '17:30') }), { codigo: 'ocupado' });
    assert.throws(() => cita(x, { telefono: '622222222', inicio: en('2027-01-13', '18:00') }), { codigo: 'ocupado' }, 'los 10 min de limpieza cuentan');
    assert.ok(cita(x, { telefono: '622222222', inicio: en('2027-01-13', '18:30') }));
  });
}
test('no se reserva fuera de horario, en festivo, en el pasado ni a horas inventadas', () => {
  const x = montar(undefined, { cerrado: ['2027-01-13'] });
  for (const [f, h] of [['2027-01-12', '15:00'], ['2027-01-13', '17:00'], ['2027-01-10', '11:00'], ['2027-01-12', '17:07'], ['2027-01-11', '10:00'], ['2027-06-01', '17:00']]) assert.throws(() => cita(x, { inicio: en(f, h) }), { codigo: 'ocupado' }, `${f} ${h}`);
  for (const i of [undefined, null, '17:00', NaN, 1e30]) assert.throws(() => cita(x, { inicio: i }), { codigo: 'ocupado' });
});
test('cancelar anula avisos; no presentarse corta la reseña', async () => {
  const x = montar(), a = cita(x), b = cita(x, { telefono: '622222222', inicio: en('2027-01-13', '10:00') });
  x.s.cancelar(a.id);
  await x.hasta(b.fin + HORA);
  assert.equal(x.s.marcarAusente(b.id), true);
  await x.hasta(b.fin + 3 * DIA);
  assert.deepEqual(tipos(x), ['confirmacion', 'recordatorio1', 'recordatorio2']);
});
test('mover una cita reprograma sus avisos', async () => {
  const x = montar(), c = cita(x);
  x.s.mover(c.id, en('2027-01-14', '11:00'));
  await x.hasta(en('2027-01-15', '12:00'));
  assert.deepEqual(tipos(x), ['confirmacion', 'recordatorio1', 'recordatorio2', 'resena']);
  assert.match(x.enviados[1].texto, /jueves 14 de enero a las 11:00/);
});
test('nada de mensajes de madrugada', async () => {
  const x = montar(undefined, { horario: { 3: ['08:30-10:00', '19:00-22:00'] } });
  const c1 = cita(x, { inicio: en('2027-01-13', '08:30') }), c2 = cita(x, { telefono: '622222222', inicio: en('2027-01-13', '20:00') });
  const m = (c, t) => x.s.bd.uno('mensajes', { ref: c.id, tipo: t })?.enviarEn;
  assert.equal(m(c1, 'recordatorio2'), en('2027-01-13', '08:00'));
  assert.equal(m(c2, 'resena'), en('2027-01-14', '10:00'));
});
test('reseña: una petición cada 90 días por persona', async () => {
  const x = montar(); cita(x); cita(x, { inicio: en('2027-01-15', '11:00') });
  await x.hasta(en('2027-01-16', '12:00'));
  assert.equal(tipos(x).filter(t => t === 'resena').length, 1);
});
test('reintenta fallos temporales y no repite tras un fallo definitivo', async () => {
  const x = montar(); cita(x);
  x.wa.falla = Object.assign(new Error('caído'), { reintentar: true });
  await x.p.pasada(); assert.equal(x.s.bd.uno('mensajes', { tipo: 'confirmacion' }).estado, 'pendiente');
  x.wa.falla = null; x.r.t += 5 * 60_000; await x.p.pasada();
  assert.deepEqual(tipos(x), ['confirmacion']);
  cita(x, { telefono: '622222222', inicio: en('2027-01-14', '17:00') });
  x.wa.falla = new Error('número no válido'); await x.p.pasada();
  assert.equal(x.s.bd.todos('mensajes', { estado: 'fallido' }).length, 1);
});
test('lista de espera: se avisa al liberarse y se lo queda la primera persona', async () => {
  const x = montar(), c = cita(x);
  const e1 = x.s.apuntarEspera({ tratamiento: 'limpieza-facial', nombre: 'Ana Gil', telefono: '633333333' }), e2 = x.s.apuntarEspera({ tratamiento: 'limpieza-facial', nombre: 'Eva Mas', telefono: '644444444' });
  x.s.cancelar(c.id); await x.p.pasada();
  assert.deepEqual(x.enviados.filter(m => m.tipo === 'espera').map(m => m.telefono), ['34633333333', '34644444444']);
  assert.match(x.bot.responder({}, { opcion: `esp:${e2.id}`, telefono: '34644444444' }).respuestas[0].texto, /^Tuyo/);
  assert.match(x.bot.responder({}, { opcion: `esp:${e1.id}`, telefono: '34633333333' }).respuestas[0].texto, /adelantado/);
  assert.equal(x.s.bd.uno('espera', { id: e1.id }).estado, 'activa');
});
test('lead de anuncio: respuesta inmediata, seguimiento solo con permiso y nunca si ya reservó', async () => {
  const x = montar();
  x.s.entraLead({ nombre: 'Luz', telefono: '655555555', tratamiento: 'peeling', marketing: true, externo: 'L1' });
  assert.equal(x.s.entraLead({ nombre: 'Luz', telefono: '655555555', externo: 'L1' }), null);
  x.s.entraLead({ nombre: 'Sol', telefono: '666666666', marketing: true, externo: 'L2' });
  x.s.entraLead({ nombre: 'Mar', telefono: '677777777', externo: 'L3' });
  await x.p.pasada();
  assert.deepEqual(tipos(x), ['leadNuevo', 'leadNuevo', 'leadNuevo']);
  cita(x, { telefono: '655555555' });
  await x.hasta(x.r.t + 26 * HORA);
  assert.deepEqual(x.enviados.filter(m => m.tipo === 'leadSeguimiento').map(m => m.telefono), ['34666666666']);
});
test('BAJA corta los avisos comerciales, no los de la cita', async () => {
  const x = montar(); cita(x);
  x.bot.responder({}, { texto: 'baja', telefono: '34612345678' });
  await x.hasta(en('2027-01-15', '12:00'));
  assert.deepEqual(tipos(x), ['confirmacion', 'recordatorio1', 'recordatorio2']);
});
test('borrado y caducidad de datos personales', () => {
  const x = montar(), c = cita(x);
  x.s.borrarPersona('612345678');
  assert.equal(x.s.cita(c.id).nombre, 'Datos borrados');
  assert.ok(!JSON.stringify(x.s.bd.t).includes('612345678'));
  const d = cita(x); x.r.t += 800 * DIA; x.s.purgar();
  assert.equal(x.s.cita(d.id).telefono, '');
});

// ── Chat ──────────────────────────────────────────────────────────────────
function charla(x, telefono) {
  let s = {};
  return e => { const r = x.bot.responder(s, { ...(typeof e === 'string' ? { texto: e } : e), telefono }); s = JSON.parse(JSON.stringify(r.sesion)); const u = r.respuestas.at(-1); return { t: r.respuestas.map(q => q.texto).join('\n'), o: u.opciones, s }; };
}
const pulsa = (di, r, re) => { const o = r.o.find(q => re.test(q.titulo)); assert.ok(o, `no hay opción ${re} en ${JSON.stringify(r.o.map(q => q.titulo))}`); return di({ opcion: o.id }); };

test('chat web: reserva completa pulsando botones', () => {
  const x = montar(), di = charla(x);
  let r = di({ opcion: 'reservar' }); r = pulsa(di, r, /Limpieza/); r = pulsa(di, r, /mié 13/); r = pulsa(di, r, /tarde/); r = pulsa(di, r, /^17:00/);
  r = di('Marta Ruiz'); r = di('hola'); assert.match(r.t, /móvil/); r = di('612 34 56 78'); assert.match(r.t, /miércoles 13 de enero a las 17:00/);
  assert.equal(x.s.bd.t.citas.length, 0, 'no reserva hasta confirmar');
  r = pulsa(di, r, /Confirmar/); assert.match(r.t, /Cita confirmada/);
  pulsa(di, r, /Sí, avisadme/);
  assert.equal(x.s.bd.uno('citas', {}).marketing, 1);
  assert.equal(x.s.bd.todos('mensajes', { tipo: 'revision' }).length, 1);
});
test('chat: una frase basta para llegar a las horas', () => {
  const x = montar(), r = charla(x)('Hola, quiero cita para una limpieza facial el miércoles por la tarde');
  assert.match(r.t, /miércoles 13 de enero/); assert.ok(r.o.some(o => o.titulo === '17:00')); assert.ok(!r.o.some(o => o.titulo === '10:00'));
});
test('chat por WhatsApp: cambiar y cancelar sin pedir código', () => {
  const x = montar(), c = cita(x), di = charla(x, '34612345678');
  let r = di('necesito cambiar mi cita'); assert.match(r.t, /17:00/); r = pulsa(di, r, /Cambiar/); r = pulsa(di, r, /jue 14/); r = pulsa(di, r, /mañana/); r = pulsa(di, r, /^11:00/);
  assert.match(r.t, /Cita cambiada: jueves 14 de enero a las 11:00/);
  r = di({ opcion: `canc:${c.id}` }); pulsa(di, r, /Sí, cancelar/);
  assert.equal(x.s.cita(c.id).estado, 'cancelada');
});
test('chat: nadie toca la cita de otra persona', () => {
  const x = montar(), c = cita(x);
  for (const tel of [undefined, '34699999999']) for (const k of ['camb', 'sicanc', 'canc', 'cita', 'conf']) charla(x, tel)({ opcion: `${k}:${c.id}` });
  assert.equal(x.s.cita(c.id).estado, 'confirmada'); assert.equal(x.s.cita(c.id).asistencia, '');
  const di = charla(x); di({ opcion: 'gestionar' }); di('612345678'); assert.match(di('AAAAAAAA').t, /No encuentro/); assert.match(di(c.codigo.toLowerCase()).t, /miércoles 13/);
});
test('chat: urgencias a una persona, dudas de la ficha y nada inventado', () => {
  const x = montar(), d = t => charla(x)(t).t;
  assert.match(d('tengo mucho dolor e hinchazón desde ayer'), /112/);
  assert.match(d('¿duele?'), /molestias breves/);
  assert.match(d('dónde estáis'), /Calle de Ejemplo/);
  assert.match(d('¿cuánto cuesta el peeling?'), /90 €/);
  assert.match(d('¿hacéis tatuajes en marte?'), /No quiero darte una respuesta equivocada/);
});
test('chat: aguanta entradas raras sin romperse', () => {
  const x = montar();
  for (const e of [{ opcion: 'hora:abc' }, { opcion: 'dia:2027-99-99' }, { opcion: 'dia:' }, { opcion: 'faq:99' }, { opcion: 'trat:nada' }, { opcion: 'confirmar' }, { opcion: 'mash:-5' }, { opcion: '__proto__' }, { opcion: 'avisar:si' }, { opcion: 'mismo' }, { texto: '<script>' }, { texto: '   ' }, { opcion: 'masd:zzz' }, { opcion: 'franja:x' }])
    for (const pre of [null, 'trat:peeling']) { const di = charla(x); if (pre) di({ opcion: pre }); assert.ok(di(e).t, JSON.stringify(e)); }
});
test('chat: todas las opciones caben en una lista de WhatsApp', () => {
  const x = montar(), vistas = new Set(), cola = [[{}, { opcion: 'menu' }]];
  for (let i = 0; cola.length && i < 400; i++) {
    const [s, e] = cola.shift(), r = x.bot.responder(structuredClone(s), { ...e, telefono: '34612345678' });
    for (const q of r.respuestas) assert.ok(q.opciones.length <= 10, `${JSON.stringify(e)}: ${q.opciones.length} opciones`);
    for (const o of r.respuestas.at(-1).opciones) { assert.ok(o.titulo.length <= 24, `título largo: ${o.titulo}`); const k = o.id.split(':')[0] + (o.id.startsWith('trat') ? o.id : ''); if (!vistas.has(k)) { vistas.add(k); cola.push([r.sesion, { opcion: o.id }]); } }
  }
  assert.ok(vistas.size > 15);
});
