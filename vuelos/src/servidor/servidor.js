import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { ErrorUsuario } from '../nucleo/util.js';
import { suscripcionValida } from './push.js';

const PUBLICO = fileURLToPath(new URL('../../publico/', import.meta.url)), CATALOGO = fileURLToPath(new URL('../../catalogo/aerolineas.json', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const resumen = t => createHash('sha256').update(t).digest('hex');

class Limite {
  constructor() { this.m = new Map(); }
  pasa(k, max) { const t = Date.now(); if (this.m.size > 20_000) for (const [c, v] of this.m) if (v.fin < t) this.m.delete(c); let v = this.m.get(k); if (!v || v.fin < t) this.m.set(k, v = { n: 0, fin: t + 60_000 }); return ++v.n <= max; }
}

export function crearServidor({ api, almacen, push, seguro = false, detrasDeProxy = false, registro = console }) {
  const limite = new Limite(), archivos = new Map();
  const ip = q => detrasDeProxy ? String(q.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim() || q.socket.remoteAddress : q.socket.remoteAddress;
  const sesion = q => { const m = /(?:^|;\s*)sesion=([\w-]{43})(?:;|$)/.exec(q.headers.cookie ?? ''); return m && m[1]; };
  const cuerpo = async q => {
    if (!/^application\/json\b/.test(q.headers['content-type'] ?? '')) throw new ErrorUsuario('Se espera JSON.', 415); // impide también los formularios de otras webs
    let t = ''; q.setEncoding('utf8'); for await (const c of q) if ((t += c).length > 10_000) throw new ErrorUsuario('Demasiado grande.', 413);
    try { const j = JSON.parse(t || '{}'); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch { /* sigue */ } throw new ErrorUsuario('JSON no válido.');
  };
  const estatico = async ruta => {
    if (archivos.has(ruta)) return archivos.get(ruta);
    const f = ruta === '/aerolineas.json' ? CATALOGO : path.join(PUBLICO, path.normalize(ruta === '/' ? '/index.html' : ruta)); if (f !== CATALOGO && !f.startsWith(PUBLICO)) return null;
    const b = await readFile(f).catch(() => null), tipo = TIPOS[path.extname(f)]; if (!b || !tipo) return null;
    const r = { b, tipo, gz: /text|json|svg|manifest/.test(tipo) ? gzipSync(b) : null, etag: `"${resumen(b).slice(0, 20)}"` }; if (!process.env.DESARROLLO) archivos.set(ruta, r); return r;
  };

  return http.createServer(async (q, r) => {
    r.setHeader('content-security-policy', CSP); r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    const json = (estado, j) => { const b = Buffer.from(JSON.stringify(j)), gz = b.length > 1000 && /gzip/.test(q.headers['accept-encoding'] ?? ''); r.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(gz ? { 'content-encoding': 'gzip' } : {}) }); r.end(gz ? gzipSync(b) : b); };
    try {
      const u = new URL(q.url, 'http://x'), metodo = q.method;
      if (u.pathname === '/salud') return json(200, { ok: true });
      if (!u.pathname.startsWith('/api/')) {
        if (metodo !== 'GET' && metodo !== 'HEAD') throw new ErrorUsuario('Método no permitido.', 405);
        let ruta; try { ruta = decodeURIComponent(u.pathname); } catch { ruta = ''; }
        const a = await estatico(ruta); if (!a) throw new ErrorUsuario('No existe.', 404);
        r.setHeader('etag', a.etag); r.setHeader('cache-control', a.tipo.startsWith('font') ? 'public, max-age=31536000' : 'no-cache');
        if (q.headers['if-none-match'] === a.etag) { r.writeHead(304); return r.end(); }
        const gz = a.gz && /gzip/.test(q.headers['accept-encoding'] ?? ''); r.writeHead(200, { 'content-type': a.tipo, vary: 'accept-encoding', ...(gz ? { 'content-encoding': 'gzip' } : {}) }); return r.end(metodo === 'HEAD' ? undefined : gz ? a.gz : a.b);
      }
      const ruta = u.pathname.slice(4), cara = /^\/(vuelos|explorar)$/.test(ruta) || metodo === 'POST';
      if (!limite.pasa(`${cara ? 'c' : 'g'}:${ip(q)}`, cara ? 40 : 300)) throw new ErrorUsuario('Demasiadas peticiones. Espera un minuto.', 429);

      const datos = metodo === 'GET' ? {} : await cuerpo(q); let token = sesion(q);
      if (!token && api.creaUsuario(metodo)) { token = randomBytes(32).toString('base64url'); r.setHeader('set-cookie', `sesion=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=34560000${seguro ? '; Secure' : ''}`); }
      const usuario = token ? resumen(token) : null; // en la base de datos solo queda el resumen

      if (ruta === '/push' && metodo === 'GET') return json(200, { clave: push.publica });
      if (ruta === '/push' && metodo === 'POST') {
        if (!suscripcionValida(datos)) throw new ErrorUsuario('Este navegador no permite notificaciones.');
        almacen.guardar('suscripciones', { id: resumen(datos.endpoint), usuario, datos: JSON.stringify({ endpoint: datos.endpoint, keys: { p256dh: datos.keys.p256dh, auth: datos.keys.auth } }), creado: Date.now() });
        const n = await push.enviar({ id: 'prueba', usuario, titulo: 'Avisos activados', texto: 'Te avisaremos aquí cuando baje uno de tus viajes.', url: '/?v=favoritos' }); return json(200, { enviado: n > 0 });
      }
      json(200, await api.manejar({ metodo, ruta, consulta: Object.fromEntries(u.searchParams), cuerpo: datos, usuario }));
    } catch (e) {
      if (!(e instanceof ErrorUsuario)) registro.error(e);
      if (!r.headersSent) json(e instanceof ErrorUsuario ? e.estado : 500, { error: e instanceof ErrorUsuario ? e.message : 'Algo ha fallado. Prueba otra vez.' }); else r.end();
    }
  });
}
