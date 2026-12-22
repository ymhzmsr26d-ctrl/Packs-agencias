import assert from 'node:assert/strict';
import { createECDH, createPublicKey, verify } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Memoria } from '../src/nucleo/almacen.js';
import { Aviasales } from '../src/servidor/aviasales.js';
import { Push, autorizacion, cifrar, clavePublica, crearClaves, suscripcionValida } from '../src/servidor/push.js';
import { crearServidor } from '../src/servidor/servidor.js';
import { Sqlite } from '../src/servidor/sqlite.js';
import { ErrorUsuario } from '../src/nucleo/util.js';

const mudo = { error() {}, log() {} };
test('cifra las notificaciones igual que el ejemplo del RFC 8291', () => {
  const r = cifrar('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { sal: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'), efimera: Buffer.from('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', 'base64url') });
  assert.equal(r.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('firma las notificaciones con la clave propia', () => {
  const jwk = crearClaves(), a = autorizacion('https://fcm.googleapis.com/x/y', jwk, 'mailto:a@example.com', 0), [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(a), [c, d, f] = t.split('.');
  assert.equal(k, clavePublica(jwk)); assert.equal(JSON.parse(Buffer.from(d, 'base64url')).aud, 'https://fcm.googleapis.com'); const { d: _, ...pub } = jwk;
  assert.ok(verify('sha256', Buffer.from(`${c}.${d}`), { key: createPublicKey({ key: pub, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(f, 'base64url')));
});
const suscripcion = endpoint => { const e = createECDH('prime256v1'); e.generateKeys(); return { endpoint, keys: { p256dh: e.getPublicKey('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') } }; };
test('solo acepta servicios de notificaciones conocidos', () => {
  for (const u of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/x']) assert.ok(suscripcionValida(suscripcion(u)), u);
  for (const u of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evilpush.apple.com.co/', 'https://fcm.googleapis.com:8443/x', 'https://notpush.apple.com/x', 'x']) assert.ok(!suscripcionValida(suscripcion(u)), u);
  assert.ok(!suscripcionValida({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url'), auth: Buffer.alloc(16).toString('base64url') } })); assert.ok(!suscripcionValida({}));
});
test('borra las suscripciones caducadas y conserva las demás', async () => {
  const almacen = new Memoria(); for (const [id, e] of [['a', 'https://fcm.googleapis.com/1'], ['b', 'https://fcm.googleapis.com/2']]) almacen.guardar('suscripciones', { id, usuario: 'u', datos: JSON.stringify(suscripcion(e)) });
  const p = new Push({ almacen, claves: crearClaves(), contacto: 'mailto:a@example.com', registro: mudo, pedir: async u => u.endsWith('1') ? { status: 410 } : { status: 201, ok: true } }); assert.equal(await p.enviar({ id: '1', usuario: 'u', titulo: 't', texto: 'x', url: '/' }), 1); assert.deepEqual(almacen.todos('suscripciones').map(s => s.id), ['b']);
});

test('Aviasales: pide en euros, traduce la respuesta y pone el marcador', async () => {
  let pedido; const datos = [{ origin: 'MAD', destination: 'BCN', origin_airport: 'MAD', destination_airport: 'BCN', price: 59, airline: 'IB', flight_number: '3002', departure_at: '2027-02-12T07:00:00+01:00', return_at: '2027-02-15T14:30:00+01:00', transfers: 0, return_transfers: 1, duration: 165, duration_to: 80, duration_back: 85, link: '/search/MAD1202BCN15021?t=abc' }];
  const a = new Aviasales({ token: 'T', marcador: '123', pedir: async (u, o) => { pedido = { u: new URL(u), o }; return { ok: true, status: 200, json: async () => ({ success: true, data: datos }) }; } }), [b] = await a.billetes({ de: 'MAD', a: 'BCN', ida: '2027-02-12', vuelta: '2027-02-15' });
  assert.equal(pedido.u.searchParams.get('currency'), 'eur'); assert.equal(pedido.u.searchParams.get('one_way'), 'false'); assert.equal(pedido.o.headers['x-access-token'], 'T'); assert.ok(!pedido.u.href.includes('token')); assert.equal(b.precio, 59); assert.equal(b.durVuelta, 85); assert.equal(b.escalasVuelta, 1); assert.equal(b.url, 'https://www.aviasales.com/search/MAD1202BCN15021?t=abc&marker=123');
  assert.equal(a.enlace('//evil.com/x'), null); assert.equal(a.enlace('javascript:alert(1)'), null);
});
test('Aviasales: los errores se explican sin enseñar el token', async () => {
  const con = r => new Aviasales({ token: 'SECRETO', pedir: async () => r }).billetes({ de: 'MAD', a: 'BCN', ida: '2027-02-12' }); await assert.rejects(con({ status: 429 }), { estado: 503 }); await assert.rejects(con({ status: 401 }), e => !(e instanceof ErrorUsuario) && !e.message.includes('SECRETO')); await assert.rejects(con({ status: 200, ok: true, json: async () => ({ success: false }) }), { estado: 502 });
});
test('Aviasales: reparte las peticiones para no pasar el límite', async () => {
  const esperas = [], a = new Aviasales({ token: 'T', porMinuto: 60, esperar: async ms => { esperas.push(ms); }, pedir: async () => ({ ok: true, status: 200, json: async () => ({ success: true, data: [] }) }) }); await Promise.all([1, 2, 3].map(() => a.billetes({ de: 'MAD', a: 'BCN', ida: '2027-02-12' }))); assert.equal(esperas.length, 2); assert.ok(esperas[1] > 1900 && esperas[1] <= 2000);
});

test('SQLite guarda, cambia, filtra y borra', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'vuelos-')); try {
    const s = new Sqlite(path.join(d, 'x.db')); s.guardar('favoritos', { id: '1', usuario: 'u', tope: 40, vuelta: null }); s.guardar('favoritos', { id: '1', tope: 30 }); s.guardar('favoritos', { id: '2', usuario: 'v' });
    assert.equal(s.uno('favoritos', { id: '1' }).tope, 30); assert.equal(s.uno('favoritos', { id: '1' }).usuario, 'u'); assert.equal(s.todos('favoritos', { usuario: 'v' }).length, 1); assert.throws(() => s.guardar('favoritos', { id: '3', 'x) --': 1 })); s.guardar('cache', { id: 'c', datos: '1', hasta: 5 }); s.borrarAntes('cache', 'hasta', 6); assert.equal(s.todos('cache').length, 0); s.borrar('favoritos', '1'); assert.equal(s.todos('favoritos').length, 1); s.db.close();
  } finally { rmSync(d, { recursive: true }); }
});

test('HTTP: sesión, seguridad y archivos', async () => {
  const vistos = [], api = { creaUsuario: m => m === 'POST', manejar: async x => { vistos.push(x); if (x.ruta === '/roto') throw new Error('detalle interno'); return { ok: 1 }; } }, almacen = new Memoria(), push = { publica: 'P', enviar: async () => 1 }, s = crearServidor({ api, almacen, push, seguro: true, registro: mudo }); await new Promise(r => s.listen(0, r)); const b = `http://localhost:${s.address().port}`;
  const post = (r, c, h = {}) => fetch(b + r, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(c) });
  try {
    let r = await fetch(`${b}/`); assert.equal(r.status, 200); assert.match(r.headers.get('content-security-policy'), /default-src 'self'/); assert.match(await r.text(), /Bajavuelo/);
    for (const u of ['/app.js', '/app.css', '/sw.js', '/manifest.webmanifest', '/figtree.woff2', '/aerolineas.json', '/icono-192.png']) { r = await fetch(b + u); assert.equal(r.status, 200, u); await r.arrayBuffer(); }
    for (const u of ['/..%2fpackage.json', '/%2e%2e/package.json', '/%00', '/%E0%A4%A']) assert.equal((await fetch(b + u)).status, 404, u);
    r = await fetch(`${b}/api/estado`); assert.equal(r.headers.get('set-cookie'), null); r = await post('/api/favoritos', {}); const c = r.headers.get('set-cookie'); assert.match(c, /HttpOnly; SameSite=Lax; .*Secure/); const token = /sesion=([^;]+)/.exec(c)[1]; await post('/api/favoritos', {}, { cookie: `sesion=${token}` }); assert.equal(vistos.at(-1).usuario, vistos.at(-2).usuario); assert.notEqual(vistos.at(-1).usuario, token);
    assert.equal((await fetch(`${b}/api/favoritos`, { method: 'POST', body: 'x=1' })).status, 415); assert.equal((await fetch(`${b}/api/favoritos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '[' })).status, 400); r = await fetch(`${b}/api/roto`); assert.equal(r.status, 500); assert.ok(!(await r.text()).includes('interno'));
    assert.equal((await post('/api/push', { endpoint: 'https://127.0.0.1/' })).status, 400); assert.equal((await post('/api/push', suscripcion('https://fcm.googleapis.com/x'))).status, 200); assert.equal(almacen.todos('suscripciones').length, 1);
    let ultimo; for (let i = 0; i < 45; i++) ultimo = (await fetch(`${b}/api/vuelos`)).status; assert.equal(ultimo, 429);
  } finally { s.close(); s.closeAllConnections(); }
});
