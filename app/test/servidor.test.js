import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { validarConfig } from '../src/nucleo/config.js';
import { Servicio } from '../src/nucleo/servicio.js';
import { Chatbot } from '../src/nucleo/chatbot.js';
import { Sqlite } from '../src/servidor/sqlite.js';
import { WhatsApp } from '../src/servidor/whatsapp.js';
import { Planificador } from '../src/servidor/planificador.js';
import { crearServidor } from '../src/servidor/servidor.js';

const escuchar = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const espera = async f => { for (let i = 0; i < 100; i++) { if (f()) return; await new Promise(r => setTimeout(r, 10)); } assert.fail('no llegó a tiempo'); };
const T = 'peeling';

async function montar(t) {
  const enviados = [];
  const meta = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c;
    r.setHeader('content-type', 'application/json');
    if (q.url.includes('/LEAD1')) return r.end(JSON.stringify({ id: 'LEAD1', campaign_name: 'Enero', field_data: [{ name: 'full_name', values: ['Luz Vega'] }, { name: 'phone_number', values: ['+34655555555'] }] }));
    enviados.push(JSON.parse(b)); r.end(JSON.stringify({ messages: [{ id: `wamid.${enviados.length}` }] }));
  });
  const env = { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '111', META_PAGE_TOKEN: 'p', META_APP_SECRET: 'secreto', META_VERIFY_TOKEN: 'verifica', PANEL_CLAVE: 'clave-larga-de-panel', CLAVE_LEADS: 'zapier', CLAVE_CALENDARIO: 'calendario-secreto-1', GRAPH_URL: await escuchar(meta), URL_PUBLICA: 'https://ejemplo.es' };
  const cfg = validarConfig(JSON.parse(readFileSync(new URL('../clientes/demo-nacarina.json', import.meta.url))));
  const servicio = new Servicio({ cfg, almacen: new Sqlite(':memory:') }), whatsapp = new WhatsApp(env), registro = { error() {} };
  const servidor = crearServidor({ servicio, chatbot: new Chatbot(servicio), whatsapp, planificador: new Planificador({ servicio, whatsapp, registro }), env, registro }), url = await escuchar(servidor);
  t.after(() => { servidor.close(); meta.close(); servidor.closeAllConnections(); meta.closeAllConnections(); });
  const post = (r, d, h = {}) => fetch(url + r, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: typeof d === 'string' ? d : JSON.stringify(d) });
  const webhook = (j, firma) => { const b = JSON.stringify(j); return post('/webhook/meta', b, { 'x-hub-signature-256': firma ?? `sha256=${createHmac('sha256', 'secreto').update(b).digest('hex')}` }); };
  const mensaje = (id, de, m) => webhook({ object: 'whatsapp_business_account', entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '111' }, messages: [{ id, from: de, ...m }] } }] }] });
  const hueco = async () => { const d = await (await fetch(`${url}/api/dias?tratamiento=${T}`)).json(); return (await (await fetch(`${url}/api/huecos?tratamiento=${T}&fecha=${d[1].fecha}`)).json())[0]; };
  return { servicio, enviados, url, post, webhook, mensaje, hueco };
}

test('reserva por web: valida, confirma por WhatsApp y permite cancelar con el enlace', async t => {
  const x = await montar(t), h = await x.hueco(), d = { tratamiento: T, inicio: h.inicio, nombre: 'Marta <b>Ruiz</b>', telefono: '612345678', privacidad: true };
  assert.equal((await x.post('/api/reservas', { ...d, privacidad: false })).status, 400);
  assert.equal((await x.post('/api/reservas', { ...d, telefono: '1' })).status, 409);
  const r = await x.post('/api/reservas', d), j = await r.json();
  assert.equal(r.status, 201);
  assert.equal((await x.post('/api/reservas', { ...d, telefono: '622222222' })).status, 409);
  await espera(() => x.enviados.length);
  assert.equal(x.enviados[0].template.name, 'cita_confirmada');
  assert.equal(x.enviados[0].template.components[0].parameters.length, 6);
  const pagina = await fetch(x.url + j.enlace), html = await pagina.text();
  assert.match(html, /Tu cita está confirmada/);
  assert.match(await (await fetch(`${x.url + j.enlace}/calendario.ics`)).text(), /BEGIN:VEVENT\r\n/);
  assert.equal((await x.post(`${j.enlace}/cancelar`, {})).status, 200);
  assert.equal((await x.post(`${j.enlace}/cancelar`, {})).status, 409);
});
test('la web, las páginas legales y los estáticos responden; no se sale de la carpeta', async t => {
  const x = await montar(t);
  for (const r of ['/', '/chat', '/privacidad', '/aviso-legal', '/cookies', '/salud', '/robots.txt', '/sitemap.xml', '/widget.js', '/publico/web.css', '/publico/fuentes/figtree.woff2', '/panel']) assert.equal((await fetch(x.url + r)).status, 200, r);
  for (const r of ['/publico/..%2f..%2f.env.ejemplo', '/publico/%2e%2e/%2e%2e/package.json', '/nada', '/cita/AAAAAAAAAAAAAAAAAAAAAAAAAA']) assert.equal((await fetch(x.url + r)).status, 404, r);
  assert.equal((await fetch(`${x.url}/%E0%A4%A`)).status, 400);
  assert.match((await fetch(`${x.url}/`)).headers.get('content-security-policy'), /frame-ancestors 'self'/);
  assert.match((await fetch(`${x.url}/chat`)).headers.get('content-security-policy'), /frame-ancestors \*/);
});
test('webhook: verificación, firma, respuesta con botones y sin duplicados', async t => {
  const x = await montar(t);
  assert.equal(await (await fetch(`${x.url}/webhook/meta?hub.mode=subscribe&hub.verify_token=verifica&hub.challenge=42`)).text(), '42');
  assert.equal((await fetch(`${x.url}/webhook/meta?hub.mode=subscribe&hub.verify_token=mal&hub.challenge=42`)).status, 403);
  assert.equal((await x.webhook({}, 'sha256=00')).status, 401);
  const m = { type: 'text', text: { body: 'hola' } };
  await x.mensaje('a1', '34612345678', m); await espera(() => x.enviados.length === 1);
  assert.equal(x.enviados[0].interactive.type, 'list');
  await x.mensaje('a1', '34612345678', m); await new Promise(r => setTimeout(r, 60));
  assert.equal(x.enviados.length, 1);
  await x.mensaje('a2', '34612345678', { type: 'interactive', interactive: { list_reply: { id: 'reservar', title: 'Reservar cita' } } }); await espera(() => x.enviados.length === 2);
  assert.ok(x.enviados[1].interactive.action.sections[0].rows.every(r => r.title.length <= 24 && r.id));
});
test('atención humana: el bot calla, recepción responde desde el panel', async t => {
  const x = await montar(t), de = '34612345678';
  await x.mensaje('b1', de, { type: 'interactive', interactive: { button_reply: { id: 'humano', title: 'Hablar' } } });
  await espera(() => x.enviados.length === 1);
  await x.mensaje('b2', de, { type: 'text', text: { body: 'Tengo una alergia a la lidocaína' } }); await espera(() => x.enviados.length === 2);
  await x.mensaje('b3', de, { type: 'text', text: { body: '¿hola?' } }); await new Promise(r => setTimeout(r, 60));
  assert.equal(x.enviados.length, 2);
  assert.equal((await fetch(`${x.url}/panel/api/datos`)).status, 401);
  assert.equal((await x.post('/panel/entrar', { clave: 'mal' })).status, 401);
  const e = await x.post('/panel/entrar', { clave: 'clave-larga-de-panel' }), cookie = e.headers.get('set-cookie').split(';')[0];
  assert.match(e.headers.get('set-cookie'), /HttpOnly; SameSite=Strict.*Secure/);
  const d = await (await fetch(`${x.url}/panel/api/datos`, { headers: { cookie } })).json();
  assert.equal(d.avisos.length, 1); assert.ok(d.avisos[0].conversacion.some(m => m.texto === '¿hola?'));
  assert.equal((await x.post('/panel/api/accion', { accion: 'responder', id: d.avisos[0].id, texto: 'Hola, soy Irene.' }, { cookie })).status, 200);
  assert.equal(x.enviados.at(-1).text.body, 'Hola, soy Irene.');
  await x.post('/panel/api/accion', { accion: 'cerrarAviso', id: d.avisos[0].id }, { cookie });
  const n = x.enviados.length; await x.mensaje('b4', de, { type: 'text', text: { body: 'hola' } }); await espera(() => x.enviados.length > n);
});
test('lead de Meta y de Zapier: contestado al momento', async t => {
  const x = await montar(t);
  await x.webhook({ object: 'page', entry: [{ changes: [{ field: 'leadgen', value: { leadgen_id: 'LEAD1' } }] }] });
  await espera(() => x.enviados.length === 1);
  assert.equal(x.enviados[0].to, '34655555555'); assert.equal(x.enviados[0].template.name, 'solicitud_recibida');
  assert.equal((await x.post('/api/leads', { nombre: 'Sol', telefono: 666666666 })).status, 401);
  assert.equal((await x.post('/api/leads', { nombre: 'Sol', telefono: 666666666 }, { 'x-clave': 'zapier' })).status, 201);
  await espera(() => x.enviados.length === 2);
});
test('panel: apuntar, bloquear agenda y calendario privado', async t => {
  const x = await montar(t), cookie = (await x.post('/panel/entrar', { clave: 'clave-larga-de-panel' })).headers.get('set-cookie').split(';')[0], h = await x.hueco();
  const a = d => x.post('/panel/api/accion', d, { cookie });
  assert.equal((await a({ accion: 'reservar', tratamiento: T, inicio: h.inicio, nombre: 'Ana Gil', telefono: '633333333' })).status, 200);
  const f = new Date(h.inicio).toISOString().slice(0, 10);
  assert.equal((await a({ accion: 'bloquear', fechaDesde: f, motivo: 'Formación' })).status, 200);
  assert.deepEqual(await (await fetch(`${x.url}/api/huecos?tratamiento=${T}&fecha=${f}`)).json(), []);
  assert.equal((await a({ accion: 'bloquear', fechaDesde: f, fechaHasta: '2020-01-01' })).status, 409);
  assert.match(await (await fetch(`${x.url}/agenda/calendario-secreto-1.ics`)).text(), /Ana Gil/);
  assert.equal((await fetch(`${x.url}/agenda/calendario-secreto-2.ics`)).status, 404);
});
test('frena los intentos de adivinar la contraseña', async t => {
  const x = await montar(t); let r;
  for (let i = 0; i < 9; i++) r = await x.post('/panel/entrar', { clave: `mal${i}` });
  assert.equal(r.status, 429);
});
