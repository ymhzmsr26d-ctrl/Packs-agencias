// Revisa la web pública de cada centro y puntúa cuánto le falta de lo que vende el pack.
// Uso: node auditar.js candidatos.csv        (o)        node auditar.js https://unaclinica.es
// Solo lee la portada y, si existe, una página de cita o contacto. Cada señal guarda su prueba.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RESERVA = { Doctoralia: /doctoralia\.|docplanner/i, Booksy: /booksy\.com/i, Treatwell: /treatwell\.|wahanda/i, Fresha: /fresha\.com/i, Calendly: /calendly\.com/i, Koibox: /koibox/i, Flowww: /flowww/i, Shore: /shore\.com|connect\.shore/i, Timify: /timify/i, SimplyBook: /simplybook/i, Bookly: /bookly/i, Amelia: /ameliabooking|wpamelia/i, Mindbody: /mindbody/i, Setmore: /setmore/i, Reservio: /reservio/i, Bewe: /bewe\.(io|co)/i, Zenoti: /zenoti/i, 'Clinic Cloud': /clinic-?cloud/i, 'Square': /squareup\.com\/appointments/i };
const CHAT = { Tidio: /tidio/i, 'Tawk.to': /tawk\.to/i, Intercom: /intercom(cdn|\.io)/i, Crisp: /crisp\.chat/i, Landbot: /landbot/i, ManyChat: /manychat/i, HubSpot: /js\.hs-scripts|hubspot/i, JivoChat: /jivo(site|chat)/i, Zendesk: /zdassets|zopim/i, LiveChat: /livechatinc/i, Botpress: /botpress/i, Voiceflow: /voiceflow/i, GoHighLevel: /leadconnectorhq|msgsndr/i, Chatbase: /chatbase/i };
const cual = (tabla, h) => Object.entries(tabla).filter(([, re]) => re.test(h)).map(([n]) => n);

export function analizar(html, { url, ms = 0, bytes = html.length }) {
  const texto = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const reserva = cual(RESERVA, html), chat = cual(CHAT, html), anios = [...texto.matchAll(/(?:©|copyright)[^\d]{0,20}(?:20\d\d\s*[-–]\s*)?(20\d\d)/gi)].map(m => +m[1]);
  if (!chat.length && /chatbot|asistente (virtual|ia\b|con ia\b)|reserv\w* (por|con) ia\b/i.test(texto)) chat.push('Asistente propio');
  // Muchas webs caídas responden 200 con la página de fábrica del servidor.
  const caida = texto.trim().length < 1500 && /site is created successfully|index of \/|apache2? .{0,20}default page|welcome to nginx|en construcci[oó]n|under construction|coming soon|pr[oó]ximamente|domain is parked|dominio aparcado/i.test(texto);
  const s = {
    https: url.startsWith('https:'), movil: /<meta[^>]+name=["']?viewport/i.test(html), titulo: (html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '').trim(), descripcion: /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{40,}/i.test(html) || /<meta[^>]+content=["'][^"']{40,}["'][^>]+name=["']description/i.test(html),
    reserva, chat, caida, whatsapp: /joinchat|wa\.me\/|api\.whatsapp\.com|whatsapp:\/\/|web\.whatsapp\.com/i.test(html), formulario: /<form[^>]*>[\s\S]*?(type=["']?(tel|email)|name=["'][^"']*(tel|phone|mail))/i.test(html), llamar: /href=["']tel:/i.test(html),
    pixelMeta: /fbevents\.js|fbq\s*\(\s*["']init|facebook\.com\/tr\?/i.test(html), googleAds: /["'/=]AW-\d+|googleadservices/i.test(html), gtm: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/i.test(html), datosEstructurados: /application\/ld\+json/i.test(html),
    avisoLegal: /aviso[\s-]*legal/i.test(html), privacidad: /privacidad|privacy/i.test(html), cookies: /cookie/i.test(html), gestor: /wp-content/i.test(html) ? 'WordPress' : /wix(static|site)/i.test(html) ? 'Wix' : /squarespace/i.test(html) ? 'Squarespace' : /shopify/i.test(html) ? 'Shopify' : '', anio: anios.length ? Math.max(...anios) : 0, ms, kb: Math.round(bytes / 1024),
    vacia: texto.trim().length < 200,
  };
  const f = [], mas = (puntos, txt) => f.push({ puntos, txt });
  if (caida) mas(20, 'La web está vacía o sin terminar');
  if (!s.reserva.length) mas(30, 'No se ve reserva online con hora real'); else mas(0, `Ya usa ${s.reserva.join(', ')}`);
  if (!s.chat.length) mas(15, 'Sin asistente que conteste solo');
  if (!s.whatsapp) mas(10, 'Sin botón de WhatsApp');
  if (!s.movil) mas(15, 'No está adaptada al móvil');
  if (!s.https) mas(10, 'Sin conexión segura (https)');
  if (!s.descripcion) mas(5, 'Sin descripción para Google');
  if (!s.datosEstructurados) mas(3, 'Sin datos estructurados para Google');
  if (s.ms > 3000) mas(7, `La portada tarda ${(s.ms / 1000).toFixed(1)} s en responder`);
  if (!s.avisoLegal || !s.privacidad) mas(5, 'No se encuentra aviso legal o privacidad en la portada');
  const necesidad = Math.min(100, f.reduce((a, x) => a + x.puntos, 0)), anuncia = s.pixelMeta || s.googleAds;
  return { señales: s, fallos: f, necesidad, anuncia };
}

async function traer(url) {
  const t = Date.now(), r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 'accept-language': 'es' } }), ms = Date.now() - t, html = (await r.text()).slice(0, 3_000_000);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return { html, url: r.url, ms };
}
export async function auditar(url) {
  const p = await traer(url); let html = p.html;
  // La reserva suele estar un clic más adentro.
  const m = [...html.matchAll(/href=["']([^"'#]+)["'][^>]*>([\s\S]{0,120}?)<\/a>/gi)].find(x => /cita|reserv|contact/i.test(x[1] + x[2]) && !/^(tel|mailto|javascript|https?:\/\/(wa\.me|api\.whatsapp))/i.test(x[1]));
  if (m) try { const u = new URL(m[1].replace(/&amp;/g, '&'), p.url); if (u.hostname === new URL(p.url).hostname && u.href !== p.url) html += (await traer(u.href)).html; } catch { /* con la portada basta */ }
  return { ...analizar(html, { url: p.url, ms: p.ms, bytes: p.html.length }), url: p.url };
}

export function leerCsv(t) {
  const filas = []; let f = [''], q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f[f.length - 1] += '"'; i++; } else if (c === '"') q = false; else f[f.length - 1] += c; } else if (c === '"') q = true; else if (c === ',') f.push(''); else if (c === '\n') { filas.push(f); f = ['']; } else if (c !== '\r') f[f.length - 1] += c; }
  if (f.length > 1 || f[0]) filas.push(f);
  const [cab, ...r] = filas; return r.map(x => Object.fromEntries(cab.map((k, i) => [k.replace(/^\ufeff/, ''), x[i] ?? ''])));
}
// Un nombre que empiece por = + - @ se ejecutaría como fórmula al abrirlo en Excel.
const celda = v => { let t = String(v ?? ''); if (/^[=+\-@\t]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
export const escribirCsv = (cab, filas) => `\ufeff${[cab, ...filas.map(f => cab.map(c => f[c]))].map(f => f.map(celda).join(',')).join('\n')}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv[2];
  if (!a) { console.error('Uso: node auditar.js candidatos.csv | https://...'); process.exit(1); }
  if (/^https?:/.test(a)) { console.log(JSON.stringify(await auditar(a), null, 2)); process.exit(0); }
  const lista = leerCsv(readFileSync(a, 'utf8')).filter(x => x.web), salida = [];
  for (let i = 0; i < lista.length; i += 5) {
    await Promise.all(lista.slice(i, i + 5).map(async x => {
      try {
        const r = await auditar(x.web), s = r.señales, anuncios = +x.anuncios_activos || 0;
        salida.push({ ...x, necesidad: r.necesidad, paga_anuncios: anuncios ? `Sí, ${anuncios} activos (biblioteca de Meta)` : s.pixelMeta ? 'Probable: tiene píxel de Meta' : s.googleAds ? 'Probable: etiqueta de Google Ads' : s.gtm ? 'Sin saber: usa Tag Manager' : 'Sin indicios', prioridad: r.necesidad + (anuncios ? 40 : r.anuncia ? 20 : 0), fallos: r.fallos.map(f => f.txt).join(' | '), reserva: s.reserva.join(' '), chat: s.chat.join(' '), whatsapp: s.whatsapp ? 'sí' : 'no', gestor: s.gestor, revisado: s.vacia ? 'A mano: la web se pinta con JavaScript' : 'ok' });
      } catch (e) { salida.push({ ...x, revisado: `Error: ${e.cause?.code ?? e.message}` }); }
    }));
  }
  salida.sort((p, q) => (q.prioridad ?? -1) - (p.prioridad ?? -1));
  const destino = a.replace(/\.csv$/, '') + '-auditados.csv';
  writeFileSync(destino, escribirCsv([...new Set(['prioridad', 'nombre', 'ciudad', 'web', ...salida.flatMap(Object.keys)])], salida));
  console.log(`${destino}: ${salida.filter(x => x.revisado === 'ok').length} revisados de ${lista.length}`);
  for (const x of salida.slice(0, 40)) console.log(`${String(x.prioridad ?? '-').padStart(4)}  ${x.nombre} · ${x.paga_anuncios ?? ''} · ${x.revisado === 'ok' ? x.fallos : x.revisado}`);
}
