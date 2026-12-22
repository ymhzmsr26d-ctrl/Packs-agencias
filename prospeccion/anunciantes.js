// Busca en la Biblioteca de Anuncios de Meta (API oficial) quién está pagando anuncios ahora mismo,
// revisa su web y ordena: primero los que pagan anuncios y tienen la web floja.
// Uso: META_ADS_TOKEN=... node anunciantes.js "clínica estética" "depilación láser" --ciudad Valencia --pais ES
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { auditar, escribirCsv } from './auditar.js';

const AJENOS = /(^|\.)(facebook|fb|instagram|messenger|whatsapp|wa|google|youtube|linktr|bit|doctoralia|booksy|treatwell)\.(com|me|es|ee|ly|be)$/i;
const CADENAS = /vivanta|dentix|vitaldent|adeslas|sanitas|caredent|centros ideal|centros único|centros unico|l[áa]serum|elha laser|hedonai|dorsia|doctoralia|treatwell|booksy|fresha/i;
export const dominio = t => { const m = String(t ?? '').trim().toLowerCase().match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/); return m && !AJENOS.test(m[1]) ? m[1] : ''; };

export function agrupar(anuncios, hoy = Date.now()) {
  const g = new Map();
  for (const a of anuncios) {
    const p = g.get(a.page_id) ?? { nombre: a.page_name, pagina: a.page_id, ids: new Set(), desde: Infinity, alcance: 0, web: '', destino: new Set(), textos: [] };
    if (p.ids.has(a.id)) continue;
    p.ids.add(a.id); p.desde = Math.min(p.desde, Date.parse(a.ad_delivery_start_time) || hoy); p.alcance += +a.eu_total_reach || 0;
    for (const c of a.ad_creative_link_captions ?? []) { p.web ||= dominio(c); if (/wa\.me|whatsapp/i.test(c)) p.destino.add('WhatsApp'); else if (/fb\.me|facebook/i.test(c)) p.destino.add('formulario o Facebook'); else if (/instagram/i.test(c)) p.destino.add('Instagram'); else if (dominio(c)) p.destino.add('web'); }
    if (a.ad_creative_bodies?.[0]) p.textos.push(a.ad_creative_bodies[0]);
    g.set(a.page_id, p);
  }
  return [...g.values()].map(p => ({ ...p, anuncios: p.ids.size, dias: Math.floor((hoy - p.desde) / 864e5), cadena: CADENAS.test(p.nombre) }));
}

async function buscar(termino, { token, pais, max }) {
  const u = new URL(`https://graph.facebook.com/${process.env.GRAPH_VERSION || 'v26.0'}/ads_archive`), r = [];
  for (const [k, v] of Object.entries({ search_terms: termino, ad_reached_countries: JSON.stringify([pais]), ad_active_status: 'ACTIVE', ad_type: 'ALL', limit: 100, fields: 'id,page_id,page_name,ad_delivery_start_time,ad_creative_bodies,ad_creative_link_captions,eu_total_reach' })) u.searchParams.set(k, v);
  for (let sig = u.href; sig && r.length < max;) {
    const x = await fetch(sig, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) }), j = await x.json();
    if (j.error) throw new Error(`Meta responde: ${j.error.error_user_msg ?? j.error.message}`);
    r.push(...j.data); sig = j.data.length ? j.paging?.next : null;
  }
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opcion = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
  const ciudad = opcion('ciudad', ''), pais = opcion('pais', 'ES'), max = +opcion('max', 500), token = process.env.META_ADS_TOKEN, terminos = args.length ? args : ['clínica estética', 'medicina estética', 'depilación láser', 'clínica dental', 'fisioterapia', 'injerto capilar'];
  if (!token) { console.error('Falta META_ADS_TOKEN. Los pasos para conseguirlo están en prospeccion/README.md'); process.exit(1); }
  const todos = [];
  for (const t of terminos) { const r = await buscar(ciudad ? `${t} ${ciudad}` : t, { token, pais, max }); console.log(`${t}: ${r.length} anuncios activos`); todos.push(...r); }
  const paginas = agrupar(todos).filter(p => !p.cadena), filas = [];
  for (let i = 0; i < paginas.length; i += 5) await Promise.all(paginas.slice(i, i + 5).map(async p => {
    let r = null, nota = p.web ? '' : 'El anuncio no lleva a una web propia';
    if (p.web) try { r = await auditar(`https://${p.web}`); } catch (e) { nota = `Web no accesible: ${e.cause?.code ?? e.message}`; }
    // Sin web propia detrás del anuncio es la mayor carencia posible.
    const necesidad = r ? r.necesidad : p.web ? 50 : 80;
    filas.push({ prioridad: necesidad + Math.min(25, p.anuncios * 3) + Math.min(15, Math.floor(p.dias / 10)), nombre: p.nombre, anuncios_activos: p.anuncios, dias_anunciandose: p.dias, alcance_ue: p.alcance, destino: [...p.destino].join(', '), web: p.web ? `https://${p.web}` : '', carencias: r ? r.fallos.filter(f => f.puntos).map(f => f.txt).join(' | ') : nota, texto_anuncio: (p.textos[0] ?? '').replace(/\s+/g, ' ').slice(0, 200), ver_anuncios: `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${pais}&view_all_page_id=${p.pagina}` });
  }));
  filas.sort((a, b) => b.prioridad - a.prioridad);
  writeFileSync('anunciantes.csv', escribirCsv(Object.keys(filas[0] ?? { nombre: '' }), filas));
  console.log(`\nanunciantes.csv: ${filas.length} centros\n`);
  for (const f of filas.slice(0, 15)) console.log(`${String(f.prioridad).padStart(4)}  ${f.nombre} · ${f.anuncios_activos} anuncios, ${f.dias_anunciandose} días · ${f.carencias}`);
}
