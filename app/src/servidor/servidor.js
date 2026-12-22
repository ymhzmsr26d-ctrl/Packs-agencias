import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErrorReserva } from '../nucleo/servicio.js';
import { esFecha } from '../nucleo/tiempo.js';
import { firmaValida, leerWebhook } from './whatsapp.js';
import { calendario } from './ics.js';
import { paginaChat, paginaCita, paginaLegal, paginaWeb } from '../web/paginas.js';

const PUBLICO = fileURLToPath(new URL('../../publico/', import.meta.url));
const TIPOS = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const igual = (a, b) => { const h = x => createHash('sha256').update(String(x)).digest(); return !!b && timingSafeEqual(h(a), h(b)); };
class Http extends Error { constructor(estado, m) { super(m); this.estado = estado; } }

class Limite {
  constructor() { this.m = new Map(); }
  pasa(clave, max, ms) {
    const t = Date.now();
    if (this.m.size > 20_000) for (const [k, v] of this.m) if (v.fin < t) this.m.delete(k);
    let v = this.m.get(clave);
    if (!v || v.fin < t) this.m.set(clave, v = { n: 0, fin: t + ms });
    return ++v.n <= max;
  }
}

export function crearServidor({ servicio: s, chatbot, whatsapp, planificador, env = {}, registro = console }) {
  const { cfg } = s, limite = new Limite(), paneles = new Map(), url = (env.URL_PUBLICA || '').replace(/\/$/, '');
  const ipDe = q => env.DETRAS_DE_PROXY === '1' ? String(q.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim() || q.socket.remoteAddress : q.socket.remoteAddress;
  const limitar = (q, que, max, ms = 60_000) => { if (!limite.pasa(`${que}:${ipDe(q)}`, max, ms)) throw new Http(429, 'Demasiadas peticiones. Espera un momento.'); };

  const cuerpo = async q => {
    const trozos = []; let n = 0;
    for await (const c of q) { if ((n += c.length) > 200_000) throw new Http(413, 'Demasiado grande'); trozos.push(c); }
    return Buffer.concat(trozos);
  };
  const json = async q => {
    if (!/^application\/json/.test(q.headers['content-type'] ?? '')) throw new Http(415, 'Se espera JSON');
    try { const j = JSON.parse((await cuerpo(q)).toString() || '{}'); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch (e) { if (e instanceof Http) throw e; }
    throw new Http(400, 'JSON no válido');
  };
  const cadena = v => typeof v === 'string' ? v : '';
  const manda = (r, estado, datos, tipo = 'application/json', extra = {}) => { r.writeHead(estado, { 'content-type': `${tipo}; charset=utf-8`, 'cache-control': 'no-store', ...extra }); r.end(tipo === 'application/json' ? JSON.stringify(datos) : datos); };

  const sesion = id => { const f = s.bd.uno('sesiones', { id }); return f ? JSON.parse(f.datos) : {}; };
  const guardarSesion = (id, d) => { const f = { datos: JSON.stringify(d), actualizada: s.ahora() }; if (s.bd.uno('sesiones', { id })) s.bd.cambiar('sesiones', id, f); else s.bd.crear('sesiones', { id, ...f }); };

  async function entraWhatsApp(x) {
    if (x.clase === 'fallo') { const m = s.bd.uno('mensajes', { idExterno: x.id }); if (m) s.bd.cambiar('mensajes', m.id, { estado: 'fallido', error: x.error }); return; }
    if (x.clase === 'lead') { if (!s.bd.uno('leads', { externo: x.id })) { s.entraLead(await whatsapp.lead(x.id)); await planificador.pasada(); } return; }
    if (s.bd.uno('conversacion', { idExterno: x.id })) return;                        // Meta reintenta: no contestar dos veces
    s.anotar(x.telefono, 'entra', x.otro ? '[audio, imagen u otro archivo]' : x.texto, x.id);
    const quiereMenu = /^\s*men[uú]\s*$/i.test(x.texto);
    if (s.atendidoPorPersona(x.telefono) && !x.opcion && !quiereMenu) return;         // hay una persona atendiendo: el bot calla
    const id = `wa:${x.telefono}`, previa = sesion(id);
    const salida = x.otro ? { sesion: previa, respuestas: [{ texto: 'De momento solo leo texto. ¿Me lo escribes?', opciones: [{ id: 'menu', titulo: 'Ver opciones' }, { id: 'humano', titulo: 'Hablar con alguien' }] }] } : chatbot.responder(previa, x);
    guardarSesion(id, salida.sesion);
    for (const r of salida.respuestas) { const ext = await whatsapp.respuesta(x.telefono, r, url); s.anotar(x.telefono, 'sale', r.texto, ext); }
    await planificador.pasada();
  }

  const galleta = q => /(?:^|;\s*)panel=([a-f0-9]{64})/.exec(q.headers.cookie ?? '')?.[1];
  const dentro = q => (paneles.get(galleta(q)) ?? 0) > Date.now();

  const rutas = {
    'GET /': (q, r) => manda(r, 200, paginaWeb(cfg, { url }), 'text/html', { 'cache-control': 'public, max-age=300' }),
    'GET /chat': (q, r) => manda(r, 200, paginaChat(cfg), 'text/html', { 'x-incrustable': '1' }),
    'GET /privacidad': (q, r) => manda(r, 200, paginaLegal(cfg, 'privacidad'), 'text/html'),
    'GET /aviso-legal': (q, r) => manda(r, 200, paginaLegal(cfg, 'aviso'), 'text/html'),
    'GET /cookies': (q, r) => manda(r, 200, paginaLegal(cfg, 'cookies'), 'text/html'),
    'GET /salud': (q, r) => manda(r, 200, { ok: true, whatsapp: whatsapp.simulado ? 'simulado' : 'activo' }),
    'GET /robots.txt': (q, r) => manda(r, 200, `User-agent: *\n${cfg.demo ? 'Disallow: /' : 'Disallow: /panel\nDisallow: /cita/'}\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`, 'text/plain'),
    'GET /sitemap.xml': (q, r) => manda(r, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url></urlset>`, 'application/xml'),
    'GET /panel': async (q, r) => manda(r, 200, await readFile(path.join(PUBLICO, 'panel.html')), 'text/html'),

    'GET /api/dias': (q, r, u) => { limitar(q, 'api', 120); manda(r, 200, s.dias(u.searchParams.get('tratamiento'), 14)); },
    'GET /api/huecos': (q, r, u) => {
      limitar(q, 'api', 120);
      const f = u.searchParams.get('fecha') ?? '';
      if (!esFecha(f)) throw new Http(400, 'Fecha no válida');
      manda(r, 200, s.huecos(u.searchParams.get('tratamiento'), f).map(h => ({ hora: h.hora, inicio: h.inicio })));
    },
    'POST /api/reservas': async (q, r) => {
      limitar(q, 'reserva', 10, 600_000);
      const d = await json(q);
      if (d.privacidad !== true) throw new Http(400, 'Tienes que aceptar la política de privacidad.');
      const c = s.reservar({ tratamiento: cadena(d.tratamiento), inicio: d.inicio, nombre: cadena(d.nombre), telefono: cadena(d.telefono), marketing: d.marketing === true, canal: 'web' });
      manda(r, 201, { cuando: s.cuando(c.inicio), codigo: c.codigo, enlace: `/cita/${c.token}` });
      planificador.pasada();
    },
    'POST /api/chat': async (q, r) => {
      limitar(q, 'chat', 60);
      const d = await json(q), id = /^[a-f0-9]{32}$/.test(d.sesion) ? d.sesion : randomBytes(16).toString('hex');
      if (!cadena(d.texto) && !cadena(d.opcion)) return manda(r, 200, { sesion: id, respuestas: [chatbot.saludo()] });
      const x = chatbot.responder(sesion(`web:${id}`), { texto: cadena(d.texto).slice(0, 500), opcion: cadena(d.opcion).slice(0, 100) });
      guardarSesion(`web:${id}`, x.sesion);
      manda(r, 200, { sesion: id, respuestas: x.respuestas });
      planificador.pasada();
    },
    // Para Zapier, Make o el formulario de otra web.
    'POST /api/leads': async (q, r) => {
      limitar(q, 'lead', 60);
      if (!igual(q.headers['x-clave'] ?? '', env.CLAVE_LEADS)) throw new Http(401, 'Clave incorrecta');
      const d = await json(q);
      const l = s.entraLead({ nombre: cadena(d.nombre), telefono: String(d.telefono ?? ''), tratamiento: cadena(d.tratamiento), origen: cadena(d.origen) || 'formulario', campana: cadena(d.campana), marketing: d.marketing === true, externo: cadena(d.externo) });
      manda(r, l ? 201 : 200, { ok: true, repetido: !l });
      planificador.pasada();
    },

    'GET /webhook/meta': (q, r, u) => {
      if (u.searchParams.get('hub.mode') !== 'subscribe' || !igual(u.searchParams.get('hub.verify_token') ?? '', env.META_VERIFY_TOKEN)) throw new Http(403, 'No autorizado');
      manda(r, 200, u.searchParams.get('hub.challenge') ?? '', 'text/plain');
    },
    'POST /webhook/meta': async (q, r) => {
      const b = await cuerpo(q);
      if (!firmaValida(b, q.headers['x-hub-signature-256'], env.META_APP_SECRET)) throw new Http(401, 'Firma no válida');
      let j; try { j = JSON.parse(b); } catch { throw new Http(400, 'JSON no válido'); }
      manda(r, 200, { ok: true });                                                     // Meta espera respuesta inmediata
      for (const x of leerWebhook(j, env.WHATSAPP_PHONE_ID)) await entraWhatsApp(x).catch(e => registro.error('Webhook:', e.message));
    },

    'POST /panel/entrar': async (q, r) => {
      limitar(q, 'clave', 8, 900_000);
      if (!igual(cadena((await json(q)).clave), env.PANEL_CLAVE)) throw new Http(401, 'Contraseña incorrecta');
      const t = randomBytes(32).toString('hex');
      for (const [k, v] of paneles) if (v < Date.now()) paneles.delete(k);
      paneles.set(t, Date.now() + 12 * 3_600_000);
      manda(r, 200, { ok: true }, 'application/json', { 'set-cookie': `panel=${t}; Path=/panel; HttpOnly; SameSite=Strict; Max-Age=43200${url.startsWith('https') ? '; Secure' : ''}` });
    },
    'POST /panel/salir': (q, r) => { paneles.delete(galleta(q)); manda(r, 200, { ok: true }, 'application/json', { 'set-cookie': 'panel=; Path=/panel; Max-Age=0' }); },
    'GET /panel/api/datos': (q, r, u) => { const f = u.searchParams.get('fecha'); manda(r, 200, { ...s.panel(esFecha(f ?? '') ? f : undefined), simulado: whatsapp.simulado }); },
    'GET /panel/api/huecos': (q, r, u) => { const f = u.searchParams.get('fecha') ?? ''; manda(r, 200, esFecha(f) ? s.huecos(u.searchParams.get('tratamiento'), f).map(h => ({ hora: h.hora, inicio: h.inicio })) : []); },
    'GET /panel/api/persona': (q, r, u) => manda(r, 200, s.exportarPersona(u.searchParams.get('telefono') ?? '')),
    'POST /panel/api/accion': async (q, r) => {
      const d = await json(q);
      if (d.accion === 'responder') {
        const a = s.bd.uno('avisos', { id: cadena(d.id) }), texto = cadena(d.texto).trim().slice(0, 1000);
        if (!a?.telefono || a.canal !== 'whatsapp' || !texto) throw new Http(400, 'No se puede responder a este aviso por WhatsApp.');
        const id = await whatsapp.respuesta(a.telefono, { texto, opciones: [] });
        s.anotar(a.telefono, 'sale', texto, id);
        return manda(r, 200, { ok: true });
      }
      const ok = s.accion(d);
      if (!ok) throw new Http(409, 'No se ha podido hacer: puede que la cita haya cambiado.');
      manda(r, 200, { ok: true });
      planificador.pasada();
    },
  };

  async function estatico(r, base, rel) {
    const f = path.join(base, rel);
    if (!f.startsWith(base) || !TIPOS[path.extname(f)]) throw new Http(404, 'No encontrado');
    let b; try { b = await readFile(f); } catch { throw new Http(404, 'No encontrado'); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] + (/\.(css|js|html|svg)$/.test(f) ? '; charset=utf-8' : ''), 'cache-control': 'public, max-age=3600' });
    r.end(b);
  }

  async function atender(q, r) {
    const u = new URL(q.url, 'http://x'), ruta = decodeURIComponent(u.pathname), metodo = q.method === 'HEAD' ? 'GET' : q.method;
    const meta = cfg.pixelId ? ' https://connect.facebook.net' : '', metaImg = cfg.pixelId ? ' https://www.facebook.com' : '';
    r.setHeader('content-security-policy', `default-src 'self'; script-src 'self'${meta}; style-src 'self' 'unsafe-inline'; img-src 'self' data:${metaImg}; connect-src 'self'${metaImg}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors ${ruta === '/chat' ? '*' : "'self'"}`);
    r.setHeader('x-content-type-options', 'nosniff');
    r.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    if (url.startsWith('https')) r.setHeader('strict-transport-security', 'max-age=31536000');

    if (ruta.startsWith('/panel/api/') && !dentro(q)) throw new Http(401, 'Inicia sesión');
    const f = rutas[`${metodo} ${ruta}`];
    if (f) return f(q, r, u);
    let m;
    if ((m = /^\/cita\/([A-Z0-9]{26})(\/calendario\.ics|\/cancelar)?$/.exec(ruta))) {
      limitar(q, 'cita', 60);
      const c = s.citaPorToken(m[1]);
      if (!c) throw new Http(404, 'No encontramos esa cita');
      if (m[2] === '/cancelar' && metodo === 'POST') { const ok = s.cancelar(c.id); planificador.pasada(); return manda(r, ok ? 200 : 409, { ok }); }
      if (metodo !== 'GET') throw new Http(405, 'Método no permitido');
      if (m[2] === '/calendario.ics') return manda(r, 200, calendario(s, [c]), 'text/calendar', { 'content-disposition': 'attachment; filename="cita.ics"' });
      if (!m[2]) return manda(r, 200, paginaCita(cfg, s, c), 'text/html', { 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' });
    }
    if (env.CLAVE_CALENDARIO && metodo === 'GET' && (m = /^\/agenda\/([\w-]{16,})\.ics$/.exec(ruta)) && igual(m[1], env.CLAVE_CALENDARIO)) {
      return manda(r, 200, calendario(s, s.bd.todos('citas', { estado: 'confirmada', inicio: { desde: s.ahora() - 7 * 86_400_000 } }), true), 'text/calendar');
    }
    if (metodo === 'GET' && ruta.startsWith('/publico/')) return estatico(r, PUBLICO, ruta.slice(9));
    if (metodo === 'GET' && ruta === '/widget.js') return estatico(r, PUBLICO, 'widget.js');
    throw new Http(404, 'No encontrado');
  }

  return http.createServer((q, r) => {
    Promise.resolve().then(() => atender(q, r)).catch(e => {
      const estado = e.estado ?? (e instanceof ErrorReserva ? 409 : e instanceof URIError ? 400 : 500);
      if (estado === 500) registro.error(e);
      if (r.headersSent) return r.end();
      manda(r, estado, { error: estado === 500 ? 'Algo ha fallado. Inténtalo de nuevo.' : e.message, codigo: e.codigo });
    });
  });
}
