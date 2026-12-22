const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Plantillas: todo lo que se inserta se escapa, salvo otras plantillas.
class Html { constructor(t) { this.t = t; } }
const esc = v => v instanceof Html ? v.t : Array.isArray(v) ? v.map(esc).join('') : v === null || v === undefined || v === false ? '' : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const h = (p, ...v) => new Html(p.reduce((a, t, i) => a + esc(v[i - 1]) + t));
const pinta = (el, x) => { el.innerHTML = esc(x); };

const local = { lee(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, guarda(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navegación privada */ } } };
async function pedir(metodo, ruta, datos) {
  if (window.API_LOCAL) return window.API_LOCAL(metodo, ruta, datos);
  const q = metodo === 'GET' && datos ? `?${new URLSearchParams(datos)}` : '';
  const r = await fetch(`/api${ruta}${q}`, metodo === 'GET' ? {} : { method: metodo, headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos ?? {}) }).catch(() => { throw new Error('No hay conexión. Prueba otra vez.'); });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? 'Algo ha fallado. Prueba otra vez.'); return j;
}

const euros = n => `${Math.round(n).toLocaleString('es-ES')} €`;
const fecha = (f, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(f).toLocaleDateString('es-ES', { timeZone: 'UTC', ...o });
const mas = (f, n) => new Date(Date.parse(f) + n * 864e5).toISOString().slice(0, 10);
const duracion = m => m ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : '';
const mayus = t => t[0].toUpperCase() + t.slice(1);
const plural = (n, s, p = `${s}s`) => `${n} ${n === 1 ? s : p}`;

let estado = { hoy: new Date().toLocaleDateString('sv-SE'), guias: [], sinLeer: 0 }, aerolineas = {}, vista, turno = 0;
const nombres = local.lee('nombres', { MAD: 'Madrid', LON: 'Londres' });
const S = { vuelos: null, explorar: null, itinerario: null, sin: new Set() };
const ponerNombre = (c, n) => { if (c && n) { nombres[c] = n; local.guarda('nombres', nombres); } };

function decir(titulo, texto) { const a = $('#aviso'); pinta(a, h`<div><b>${titulo}</b>${texto}</div>`); clearTimeout(decir.t); decir.t = setTimeout(() => pinta(a, ''), 6000); }
function contador(n) { estado.sinLeer = n; const b = $('#sinleer'); b.hidden = !n; pinta(b, h`${n}`); b.setAttribute('aria-label', plural(n, 'aviso sin leer', 'avisos sin leer')); }
async function compartir(texto) {
  const url = location.href;
  try { if (navigator.share) await navigator.share({ title: texto, url }); else { await navigator.clipboard.writeText(url); decir('Enlace copiado', texto); } } catch (e) { if (e.name !== 'AbortError') decir('No se pudo compartir', 'Copia la dirección del navegador.'); }
}
const enUrl = (v, d) => { if (!window.API_LOCAL) history.replaceState(null, '', `?${new URLSearchParams(Object.entries({ v, ...d }).filter(([, x]) => x !== null && x !== undefined && x !== '' && x !== false).map(([k, x]) => [k, x === true ? '1' : x]))}`); };
const error = (el, e) => pinta(el, h`<div class="cargando" role="alert">${e.message}</div>`);

/* Campo de ciudad con sugerencias */
const campoCiudad = (id, etiqueta, codigo) => h`<div class="campo"><label for="${id}">${etiqueta}</label><input id="${id}" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-l" autocomplete="off" spellcheck="false" placeholder="Ciudad o aeropuerto" value="${nombres[codigo] ?? codigo ?? ''}" data-codigo="${codigo ?? ''}"><ul class="lista" id="${id}-l" role="listbox" hidden></ul></div>`;
function activarCiudad(id, alElegir) {
  const i = $(`#${id}`), l = $(`#${id}-l`); let op = [], act = -1, n = 0, reloj;
  const cerrar = () => { l.hidden = true; act = -1; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); };
  const marcar = k => { act = k; $$('li', l).forEach((x, j) => { x.setAttribute('aria-selected', j === k); if (j === k) { x.scrollIntoView({ block: 'nearest' }); i.setAttribute('aria-activedescendant', x.id); } }); };
  const elegir = o => { i.value = o.nombre; i.dataset.codigo = o.codigo; ponerNombre(o.codigo, o.nombre); cerrar(); alElegir?.(o); };
  i.addEventListener('focus', () => i.select());
  i.addEventListener('input', () => {
    i.dataset.codigo = ''; clearTimeout(reloj); const k = ++n;
    reloj = setTimeout(async () => { const r = i.value.trim() ? await pedir('GET', '/lugares', { q: i.value }).catch(() => []) : []; if (k !== n || document.activeElement !== i) return; op = r; if (!op.length) return cerrar(); pinta(l, op.map((o, j) => h`<li role="option" id="${id}-${j}" data-j="${j}" class="${o.hijo ? 'hijo' : ''}"><span>${o.nombre}</span><small>${o.hijo ? o.detalle : h`${o.pais}<br>${o.detalle}`}</small></li>`)); l.hidden = false; i.setAttribute('aria-expanded', 'true'); marcar(0); }, 120);
  });
  i.addEventListener('keydown', e => { if (l.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); marcar((act + (e.key === 'ArrowDown' ? 1 : -1) + op.length) % op.length); } else if (e.key === 'Enter' || e.key === 'Tab') { if (act >= 0) { if (e.key === 'Enter') e.preventDefault(); elegir(op[act]); } } else if (e.key === 'Escape') cerrar(); });
  l.addEventListener('pointerdown', e => { e.preventDefault(); const x = e.target.closest('li'); if (x) elegir(op[x.dataset.j]); });
  i.addEventListener('blur', () => { cerrar(); n++; });
}
// Si han escrito el nombre y no han elegido de la lista, se toma la primera sugerencia.
async function codigoDe(id) { const i = $(`#${id}`); if (i.dataset.codigo) return i.dataset.codigo; if (!i.value.trim()) throw new Error('Escribe de dónde sales y a dónde vas.'); const [o] = await pedir('GET', '/lugares', { q: i.value }); if (!o) throw new Error(`No encuentro «${i.value}».`); i.value = o.nombre; ponerNombre(o.codigo, o.nombre); return i.dataset.codigo = o.codigo; }

/* Vuelos */
const porDefecto = () => { const v = mas(estado.hoy, 45), ida = mas(v, (5 - new Date(v).getUTCDay() + 7) % 7); return { de: local.lee('origen', 'MAD'), a: 'LON', ida, vuelta: mas(ida, 3), directo: false }; };
function verVuelos() {
  const q = S.vuelos ??= porDefecto();
  pinta($('#vista'), h`<section class="banda sol"><h1>¿A dónde quieres volar?</h1>
    <form class="busca" id="fv"><div class="par">${campoCiudad('de', 'Desde', q.de)}<button type="button" id="girar" aria-label="Intercambiar origen y destino"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 2 9l5 5v-4h9V8H7zm10 6v4H8v2h9v4l5-5z"/></svg></button>${campoCiudad('a', 'Hasta', q.a)}</div>
    <div class="fechas"><label class="campo"><span>Ida</span><input type="date" id="ida" required min="${estado.hoy}" value="${q.ida}"></label><label class="campo"><span>Vuelta (opcional)</span><input type="date" id="vuelta" min="${q.ida}" value="${q.vuelta ?? ''}"></label></div>
    <button class="si">Buscar</button><label class="marcar"><input type="checkbox" id="directo" ${q.directo ? new Html('checked') : ''}>Solo vuelos directos</label></form></section><div id="res"></div>`);
  activarCiudad('de'); activarCiudad('a');
  $('#girar').onclick = () => { const d = $('#de'), a = $('#a'); [d.value, a.value] = [a.value, d.value]; [d.dataset.codigo, a.dataset.codigo] = [a.dataset.codigo, d.dataset.codigo]; };
  $('#ida').onchange = e => { const v = $('#vuelta'); if (!e.target.value) return; if (v.value && v.value < e.target.value) v.value = mas(e.target.value, 3); v.min = e.target.value; };
  $('#fv').onsubmit = async e => { e.preventDefault(); try { Object.assign(q, { de: await codigoDe('de'), a: await codigoDe('a'), ida: $('#ida').value, vuelta: $('#vuelta').value || null, directo: $('#directo').checked }); local.guarda('origen', q.de); buscar(); } catch (x) { error($('#res'), x); } };
  buscar();
}
const consulta = q => ({ de: q.de, a: q.a, ida: q.ida, ...(q.vuelta ? { vuelta: q.vuelta } : {}), ...(q.directo ? { directo: '1' } : {}) });
async function buscar() {
  const q = S.vuelos, t = ++turno, res = $('#res'); enUrl('vuelos', consulta(q));
  pinta(res, h`<div class="banda"><div class="cargando">Comparando aeropuertos, fechas y billetes sueltos…</div></div>`);
  try { const r = await pedir('GET', '/vuelos', consulta(q)); if (t !== turno || vista !== 'vuelos') return; ponerNombre(r.de, r.deNombre); ponerNombre(r.a, r.aNombre); verResultado(r); } catch (e) { if (t === turno && vista === 'vuelos') error(res, e); }
}
const VEREDICTO = { bueno: 'Buen precio', normal: 'Precio normal', caro: 'Precio alto' };
function verResultado(r) {
  const res = $('#res'), mejor = r.vuelos[0], mes = r.ida.slice(0, 7), dias = r.calendario.filter(d => d.dia.startsWith(mes)), con = dias.filter(d => d.precio), max = Math.max(...con.map(d => d.precio)), min = Math.min(...con.map(d => d.precio));
  const n = r.vuelta ? Math.round((Date.parse(r.vuelta) - Date.parse(r.ida)) / 864e5) : 0, cerca = r.calendario.filter(d => d.precio && d.dia !== r.ida && Math.abs(Date.parse(d.dia) - Date.parse(r.ida)) <= 3 * 864e5).sort((a, b) => a.precio - b.precio)[0], ahorro = mejor && cerca ? mejor.precio - cerca.precio : 0;
  const v = r.veredicto, titulo = `${r.deNombre} → ${r.aNombre}`;
  pinta(res, h`<section class="banda resumen"><div><h2>${titulo}</h2><p class="gris">${mayus(fecha(r.ida))}${r.vuelta ? ` – ${fecha(r.vuelta)}` : ''}, 1 adulto</p>
    ${mejor ? h`<p class="precio">${euros(mejor.precio)}</p>${v ? h`<p><b>${VEREDICTO[v.nivel]}.</b> ${v.caros >= 50 ? `Más barato que salir el ${v.caros} % de los días de` : `Hay días más baratos en`} ${fecha(r.ida, { month: 'long' })}.</p>` : ''}${ahorro >= 5 ? h`<button class="no" data-dia="${cerca.dia}">Ahorra ${euros(ahorro)} saliendo el ${fecha(cerca.dia)}</button>` : ''}` : h`<p>No hay precios recientes para esas fechas. Puedes guardarlo y te avisaremos cuando aparezca uno por debajo de tu límite.</p>`}
    <div class="acciones"><button class="si azul" id="seguir">${r.favorito ? 'Ya lo sigues: ver aviso' : 'Avísame si baja'}</button>${window.API_LOCAL ? '' : h`<button id="comp">Compartir</button>`}</div></div>
    ${con.length > 1 ? h`<div><h3>${n ? `Precio de ${plural(n, 'noche')} según el día de salida` : 'Precio según el día de salida'}</h3><div class="barras" id="barras">${dias.map(d => h`<button data-dia="${d.dia}" ${d.precio ? '' : new Html('disabled')} class="${!d.precio ? 'nada' : d.precio <= min * 1.08 ? 'barato' : ''}" style="${d.precio ? `height:${Math.round(16 + 68 * d.precio / max)}%` : ''}" aria-pressed="${d.dia === r.ida}" aria-label="${fecha(d.dia, { day: 'numeric', month: 'long' })}: ${d.precio ? euros(d.precio) : 'sin precio'}" title="${fecha(d.dia)}${d.precio ? `: ${euros(d.precio)}` : ''}">${d.dia === r.ida && d.precio ? h`<i>${euros(d.precio)}</i>` : ''}</button>`)}</div><div class="dias"><span>${fecha(dias[0].dia, { day: 'numeric', month: 'short' })}</span><span>${fecha(dias.at(-1).dia, { day: 'numeric', month: 'short' })}</span></div><p class="chico gris">En azul, los días más baratos (desde ${euros(min)}). ${n ? 'Suma de dos billetes sueltos. ' : ''}Toca un día para verlo.</p></div>` : ''}</section>
    ${mejor ? h`<section class="banda" style="padding-top:0"><h2>${plural(r.vuelos.length, 'opción', 'opciones')}</h2><div class="filtros"><select id="orden" aria-label="Ordenar"><option value="precio">Más baratos primero</option><option value="minutos">Más rápidos primero</option><option value="sale">Salida más temprana</option></select><select id="cia" aria-label="Aerolínea"><option value="">Todas las aerolíneas</option>${[...new Set(r.vuelos.flatMap(x => x.tramos.map(t => t.aerolinea)))].filter(Boolean).map(c => h`<option value="${c}">${aerolineas[c] ?? c}</option>`)}</select><label class="marcar"><input type="checkbox" id="sinesc">Sin escalas</label>${r.vuelta ? h`<label class="marcar"><input type="checkbox" id="juntos">Un solo billete</label>` : ''}</div><div id="vuelos"></div></section>` : ''}
    <section class="banda sol"><div class="dosCol"><div><h2>Antes de comprar, compáralo en directo</h2><p>${r.incompleto ? 'Parte de las consultas ha fallado, así que puede faltar alguna opción. ' : ''}Estos precios son los últimos que se han visto y pueden haber cambiado. Comprueba también el equipaje.</p><div class="fuera">${fueras(r)}</div></div>${r.guia ? h`<div><h2>¿Qué hacer en ${r.aNombre.replace(/ \(.*/, '')}?</h2><p>${r.vuelta ? `Itinerario día a día para tus ${plural(n + 1, 'día')}, ajustado a tus vuelos.` : 'Itinerario día a día con lo imprescindible.'}</p><button class="si" id="plan" style="margin-top:10px">Ver itinerario</button></div>` : ''}</div></section>`);
  if (mejor) { const f = () => pintarVuelos(r); for (const i of ['orden', 'cia', 'sinesc', 'juntos']) if ($(`#${i}`)) $(`#${i}`).onchange = f; f(); }
  $$('[data-dia]', res).forEach(b => b.onclick = () => { const q = S.vuelos; q.ida = b.dataset.dia; if (q.vuelta) q.vuelta = mas(q.ida, n); $('#ida').value = q.ida; $('#vuelta').value = q.vuelta ?? ''; $('#vuelta').min = q.ida; buscar(); });
  $('#seguir').onclick = () => r.favorito ? ir('favoritos') : ventanaAviso({ ...r, precio: mejor?.precio });
  if ($('#comp')) $('#comp').onclick = () => compartir(`${titulo}${mejor ? ` desde ${euros(mejor.precio)}` : ''}`);
  if ($('#plan')) $('#plan').onclick = () => {
    const ll = mejor?.tramos[0].llega?.slice(11), sa = r.vuelta && mejor?.tramos[1]?.sale.slice(11), dias = Math.min(7, r.vuelta ? n + 1 : 3);
    S.sin = new Set(); S.itinerario = { ciudad: r.guia, dias, desde: r.ida, llegada: !ll || ll < '13:00' ? 'manana' : ll < '18:00' ? 'tarde' : 'noche', salida: !sa ? 'tarde' : sa < '14:00' ? 'manana' : sa < '20:00' ? 'tarde' : 'noche', ritmo: 'normal' }; ir('itinerario');
  };
}
function fueras(r) {
  const k = r.vuelta ? `${r.ida}/${r.vuelta}` : r.ida, g = `Flights from ${r.de} to ${r.a} on ${r.ida}${r.vuelta ? ` through ${r.vuelta}` : ' one way'}`;
  return [['Google Flights', `https://www.google.com/travel/flights?${new URLSearchParams({ q: g, curr: 'EUR', hl: 'es' })}`], ['Kayak', `https://www.kayak.es/flights/${r.de}-${r.a}/${k}?sort=price_a`]].map(([n, u]) => h`<a href="${u}" target="_blank" rel="noopener">${n}</a>`);
}
const verTramo = t => { const otro = t.llega && t.llega.slice(0, 10) > t.sale.slice(0, 10); return h`<div class="tramo"><div><b>${t.sale.slice(11)}</b>${t.desde}</div><div class="linea ${t.escalas ? 'con' : ''}">${duracion(t.minutos)}<br>${t.escalas ? plural(t.escalas, 'escala') : 'Directo'}</div><div><b>${t.llega ? t.llega.slice(11) : '–'}${otro ? new Html('<sup class="chico">+1</sup>') : ''}</b>${t.hasta}</div><p class="chico gris">${fecha(t.sale.slice(0, 10))}, ${aerolineas[t.aerolinea] ?? t.aerolinea}${t.numero ? ` ${t.aerolinea}${t.numero}` : ''}</p></div>`; };
function pintarVuelos(r, todos) {
  const o = $('#orden').value, c = $('#cia').value, tot = x => x.tramos.reduce((s, t) => s + (t.minutos ?? 9999), 0);
  const l = r.vuelos.filter(x => (!c || x.tramos.some(t => t.aerolinea === c)) && (!$('#sinesc').checked || x.tramos.every(t => !t.escalas)) && !($('#juntos')?.checked && x.sueltos)).sort((a, b) => o === 'precio' ? a.precio - b.precio : o === 'minutos' ? tot(a) - tot(b) : a.tramos[0].sale.localeCompare(b.tramos[0].sale));
  pinta($('#vuelos'), l.length ? h`${l.slice(0, todos ? 99 : 8).map(x => h`<article class="vuelo"><div>${x.tramos.map(verTramo)}</div><div class="compra"><div><strong>${euros(x.precio)}</strong>${x.sueltos ? h`<br><span class="chico gris">Dos billetes sueltos: si uno se cancela, el otro no se devuelve</span>` : ''}</div>${x.enlaces.filter(e => e.url).map((e, i) => h`<a href="${e.url}" target="_blank" rel="noopener sponsored">${x.sueltos ? `Ver ${i ? 'vuelta' : 'ida'} (${euros(e.precio)})` : 'Ver oferta'}</a>`)}</div></article>`)}${!todos && l.length > 8 ? h`<button class="no" id="mas">Ver ${plural(l.length - 8, 'opción', 'opciones')} más</button>` : ''}` : h`<div class="cargando">Ninguna opción cumple esos filtros.</div>`);
  if ($('#mas')) $('#mas').onclick = () => pintarVuelos(r, true);
}

/* Avisos de precio */
function ventanaAviso(r) {
  const v = $('#ventana'), editar = !!r.id; let bajada = editar ? r.bajada : 10;
  pinta(v, h`<form id="fa"><h2>${editar ? 'Cambiar aviso' : 'Avísame si baja'}</h2><p class="gris">${r.deNombre} → ${r.aNombre}, ${fecha(r.ida)}${r.vuelta ? ` – ${fecha(r.vuelta)}` : ''}.${r.precio ? ` Ahora, ${euros(r.precio)}.` : ''}</p>
    <div><b id="lb">Cuando baje al menos</b><div class="ficha" role="group" aria-labelledby="lb">${[10, 15, 25, 50].map(n => h`<button type="button" data-n="${n}">${n} €</button>`)}<button type="button" data-n="0">No usar</button></div></div>
    <label class="campo"><span>O cuando cueste menos de (€)</span><input id="tope" type="number" inputmode="numeric" min="1" max="20000" step="1" placeholder="${r.precio ? `Por ejemplo, ${Math.max(1, Math.round(r.precio * .8))}` : 'Por ejemplo, 60'}" value="${r.tope ?? ''}"></label>
    <p id="ea" class="sube" role="alert"></p><div class="acciones"><button class="si azul" id="ok">Guardar</button><button type="button" id="cerrar">Cancelar</button></div></form>`);
  const marcar = () => $$('[data-n]', v).forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === (bajada ?? 0))); marcar();
  $$('[data-n]', v).forEach(b => b.onclick = () => { bajada = +b.dataset.n || null; marcar(); }); $('#cerrar').onclick = () => v.close();
  $('#fa').onsubmit = async e => {
    e.preventDefault(); $('#ok').disabled = true; const c = { bajada, tope: $('#tope').value || null };
    try {
      if (editar) await pedir('PATCH', `/favoritos/${r.id}`, c); else await pedir('POST', '/favoritos', { de: r.de, a: r.a, ida: r.ida, vuelta: r.vuelta, directo: r.directo, ...c });
      v.close(); if (!editar) decir('Guardado en favoritos', 'Revisaremos el precio por ti.'); ir('favoritos');
    } catch (x) { $('#ea').textContent = x.message; $('#ok').disabled = false; }
  };
  v.showModal();
}
const chispa = l => { if (l.length < 2) return ''; const p = l.map(x => x.p), a = Math.min(...p), b = Math.max(...p), y = v => 42 - (b === a ? .5 : (v - a) / (b - a)) * 38; let d = `M0 ${y(p[0])}`; p.slice(1).forEach((v, i) => { d += `L${300 * (i + 1) / (p.length - 1)} ${y(v)}`; }); return h`<svg viewBox="0 0 300 46" preserveAspectRatio="none" role="img" aria-label="Precio desde que lo sigues: de ${euros(p[0])} a ${euros(p.at(-1))}"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>`; };
const condicion = f => [f.bajada && `baje ${euros(f.bajada)} o más`, f.tope && `cueste ${euros(f.tope)} o menos`].filter(Boolean).join(' o ');
async function verFavoritos() {
  enUrl('favoritos', {}); const m = $('#vista'), t = ++turno;
  let f, a; try { [f, a] = await Promise.all([pedir('GET', '/favoritos'), pedir('GET', '/avisos')]); } catch (e) { return error(m, e); }
  if (t !== turno || vista !== 'favoritos') return;
  pinta(m, h`<section class="banda sol"><h1>Tus vuelos vigilados</h1><p style="margin-top:8px">${f.length ? `Seguimos ${plural(f.length, 'viaje')}. Te avisamos cuando se cumpla tu condición.` : 'Busca un vuelo, pulsa «Avísame si baja» y aparecerá aquí.'}</p>${f.length ? '' : h`<button class="si" id="ab" style="margin-top:14px">Buscar un vuelo</button>`}<div id="permiso"></div></section>
    ${f.length ? h`<section class="banda"><div class="favs" style="margin-top:0">${f.map(x => { const dif = x.actual && x.inicial ? x.actual - x.inicial : 0; return h`<article class="panel fav" data-id="${x.id}"><div><h3>${x.deNombre} → ${x.aNombre}</h3><p class="chico gris">${mayus(fecha(x.ida))}${x.vuelta ? ` – ${fecha(x.vuelta)}` : ', solo ida'}${x.directo ? ', directo' : ''}</p></div>
      <p><span class="num">${x.actual ? euros(x.actual) : 'Sin precio'}</span> ${dif < -.5 ? h`<span class="baja">${euros(-dif)} menos que al guardarlo</span>` : dif > .5 ? h`<span class="sube">${euros(dif)} más que al guardarlo</span>` : ''}</p>${chispa(x.historial)}<p>${x.pasado ? 'Este viaje ya ha pasado.' : `Te avisamos cuando ${condicion(x)}.`}</p>
      <div class="acciones"><button data-ac="ver">Ver vuelos</button><button data-ac="cambiar">Cambiar aviso</button><button data-ac="borrar">Dejar de seguir</button>${estado.demo ? h`<button data-ac="simular">Simular una bajada</button>` : ''}</div></article>`; })}</div></section>` : ''}
    ${a.length ? h`<section class="banda" style="padding-top:0"><h2>Avisos</h2><ul class="avisos" style="margin-top:10px">${a.map(x => h`<li class="${x.leido ? '' : 'nuevo'}"><b>${x.titulo}</b>${x.texto} <span class="chico gris">${new Date(x.creado).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></li>`)}</ul></section>` : ''}`);
  if ($('#ab')) $('#ab').onclick = () => ir('vuelos');
  if (f.length) permiso();
  $$('[data-ac]').forEach(b => b.onclick = async () => {
    const x = f.find(y => y.id === b.closest('[data-id]').dataset.id), ac = b.dataset.ac;
    if (ac === 'ver') { S.vuelos = { de: x.de, a: x.a, ida: x.ida < estado.hoy ? estado.hoy : x.ida, vuelta: x.vuelta, directo: x.directo }; ponerNombre(x.de, x.deNombre); ponerNombre(x.a, x.aNombre); return ir('vuelos'); }
    if (ac === 'cambiar') return ventanaAviso({ ...x, precio: x.actual });
    b.disabled = true;
    try {
      if (ac === 'borrar') { await pedir('DELETE', `/favoritos/${x.id}`); decir('Ya no lo seguimos', `${x.deNombre} → ${x.aNombre}`); }
      if (ac === 'simular') { await pedir('POST', `/demo/bajar/${x.id}`); const [n] = await pedir('GET', '/avisos'); if (n && !n.leido && n.favorito === x.id) decir(n.titulo, n.texto); else decir('Ha bajado, pero poco', 'Todavía no cumple tu condición. Simula otra bajada.'); }
      verFavoritos();
    } catch (e) { decir('No se pudo', e.message); b.disabled = false; }
  });
  if (a.some(x => !x.leido)) pedir('POST', '/avisos/leidos').then(() => contador(0)).catch(() => {});
}
async function permiso() {
  const p = $('#permiso'); if (window.API_LOCAL) return pinta(p, h`<p class="chico" style="margin-top:12px">En la aplicación instalada, cada aviso llega como notificación al móvil. Aquí puedes probarlo con «Simular una bajada».</p>`);
  const caja = x => pinta(p, h`<div style="margin-top:14px">${x}</div>`), iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return caja(iOS ? h`<b>Para recibir notificaciones en iPhone:</b> pulsa Compartir, «Añadir a pantalla de inicio», y abre Bajavuelo desde ahí.` : 'Este navegador no permite notificaciones. Verás los avisos aquí.');
  if (Notification.permission === 'denied') return caja('Has bloqueado las notificaciones. Actívalas en los ajustes del navegador; mientras tanto, verás los avisos aquí.');
  const reg = await navigator.serviceWorker.register('/sw.js'); if (await reg.pushManager.getSubscription()) return;
  caja(h`<button class="si" id="act">Recibir notificaciones</button>`);
  $('#act').onclick = async () => {
    try {
      if (await Notification.requestPermission() !== 'granted') return permiso();
      const { clave } = await pedir('GET', '/push'), b = atob(clave.replace(/-/g, '+').replace(/_/g, '/')), k = Uint8Array.from(b, c => c.charCodeAt(0)); await navigator.serviceWorker.ready;
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
      try { const r = await pedir('POST', '/push', s.toJSON()); decir('Avisos activados', r.enviado ? 'Te hemos mandado una notificación de prueba.' : 'La prueba no ha salido; los avisos también aparecerán aquí.'); } catch (e) { await s.unsubscribe(); throw e; }
      pinta(p, '');
    } catch (e) { decir('No se pudieron activar', e.message); }
  };
}

/* Explorar */
function verExplorar() {
  const q = S.explorar ??= { de: local.lee('origen', 'MAD'), mes: mas(estado.hoy, 45).slice(0, 7), max: '' }, meses = Array.from({ length: 11 }, (_, i) => { const d = new Date(`${estado.hoy.slice(0, 7)}-01`); d.setUTCMonth(d.getUTCMonth() + i); return d.toISOString().slice(0, 7); });
  pinta($('#vista'), h`<section class="banda sol"><h1>¿Dónde puedo ir por poco dinero?</h1><form class="opciones" id="fe">${campoCiudad('ede', 'Desde', q.de)}<label class="campo"><span>Mes</span><select id="mes">${meses.map(m => h`<option value="${m}" ${m === q.mes ? new Html('selected') : ''}>${mayus(fecha(`${m}-01`, { month: 'long', year: 'numeric' }))}</option>`)}</select></label><label class="campo"><span>Presupuesto por trayecto (€)</span><input id="max" type="number" inputmode="numeric" min="1" placeholder="Sin límite" value="${q.max}"></label></form></section><section class="banda" id="dest"></section>`);
  let datos = [];
  const lista = () => { const l = datos.filter(d => !q.max || d.precio <= +q.max); pinta($('#dest'), h`<h2>${l.length ? `${plural(l.length, 'destino')} desde ${euros(l[0].precio)}` : 'Ningún destino con ese presupuesto'}</h2><p class="gris" style="margin:4px 0 16px">Solo ida, el día más barato del mes.</p><div class="destinos">${l.map(d => h`<button data-c="${d.codigo}"><b>${d.nombre}</b><strong>${euros(d.precio)}</strong><small>${d.pais}</small><small>${fecha(d.dia)}${d.escalas ? `, ${plural(d.escalas, 'escala')}` : ''}</small></button>`)}</div>`); $$('[data-c]').forEach(b => b.onclick = () => { const d = datos.find(x => x.codigo === b.dataset.c); ponerNombre(d.codigo, d.nombre); S.vuelos = { de: q.de, a: d.codigo, ida: d.dia, vuelta: null, directo: false }; ir('vuelos'); }); };
  const traer = async () => { const t = ++turno; enUrl('explorar', q); pinta($('#dest'), h`<div class="cargando">Buscando destinos…</div>`); try { const r = await pedir('GET', '/explorar', { de: q.de, mes: q.mes }); if (t !== turno || vista !== 'explorar') return; datos = r.destinos; if (datos.length) lista(); else pinta($('#dest'), h`<div class="cargando">No hay precios recientes para ese mes. Prueba con otro.</div>`); } catch (e) { if (t === turno && vista === 'explorar') error($('#dest'), e); } };
  activarCiudad('ede', o => { q.de = o.codigo; traer(); }); $('#mes').onchange = e => { q.mes = e.target.value; traer(); }; $('#max').oninput = e => { q.max = e.target.value; if (datos.length) lista(); }; $('#fe').onsubmit = e => e.preventDefault(); traer();
}

/* Itinerario */
function verItinerario() {
  const q = S.itinerario ??= { ciudad: 'LON', dias: 3, desde: S.vuelos?.ida ?? porDefecto().ida, llegada: 'manana', salida: 'tarde', ritmo: 'normal' };
  const sel = (id, et, op) => h`<label class="campo"><span>${et}</span><select id="${id}">${op.map(([v, t]) => h`<option value="${v}" ${String(q[id]) === String(v) ? new Html('selected') : ''}>${t}</option>`)}</select></label>`;
  pinta($('#vista'), h`<section class="banda sol"><h1 id="ti">Itinerario</h1><form class="opciones" id="fi">${sel('ciudad', 'Ciudad', estado.guias.map(g => [g.codigo, g.nombre]).sort((a, b) => a[1].localeCompare(b[1], 'es')))}${sel('dias', 'Días', [1, 2, 3, 4, 5, 6, 7].map(n => [n, plural(n, 'día')]))}<label class="campo"><span>Primer día</span><input type="date" id="desde" min="${estado.hoy}" value="${q.desde ?? ''}"></label>${sel('llegada', 'Llegas', [['manana', 'Por la mañana'], ['tarde', 'Por la tarde'], ['noche', 'Por la noche']])}${sel('salida', 'Te vas', [['manana', 'Por la mañana'], ['tarde', 'Por la tarde'], ['noche', 'Por la noche']])}${sel('ritmo', 'Ritmo', [['tranquilo', 'Tranquilo'], ['normal', 'Normal'], ['intenso', 'Intenso']])}</form></section><div id="plan"></div>`);
  $$('#fi select,#fi input').forEach(i => i.onchange = () => { if (i.id === 'ciudad') S.sin = new Set(); q[i.id] = i.id === 'dias' ? +i.value : i.value; traerPlan(); }); $('#fi').onsubmit = e => e.preventDefault(); traerPlan();
}
const textoPlan = (r, q) => [`${r.nombre}, ${plural(q.dias, 'día')}`, ...r.dias.map((d, i) => `\nDía ${i + 1}${d.fecha ? ` (${fecha(d.fecha)})` : ''}: ${d.titulo}\n${d.pasos.map(p => `${p.hora} ${p.nombre}`).join('\n')}`)].join('\n');
async function traerPlan() {
  const q = S.itinerario, t = ++turno, m = $('#plan'), datos = { ...q, desde: q.desde || '', sin: [...S.sin].join() }; enUrl('itinerario', datos);
  let r; try { r = await pedir('GET', '/itinerario', datos); } catch (e) { if (t === turno) error(m, e); return; } if (t !== turno || vista !== 'itinerario') return;
  $('#ti').textContent = `${r.nombre} en ${plural(q.dias, 'día')}`;
  pinta(m, h`<section class="banda dosCol"><div>${r.dias.map((d, i) => h`<article class="dia"><header><h2>Día ${i + 1}: ${d.titulo}</h2><span class="gris">${d.fecha ? mayus(fecha(d.fecha, { weekday: 'long', day: 'numeric', month: 'long' })) : ''}</span></header>${d.pasos.length ? h`<ol>${d.pasos.map(p => p.tipo === 'comida' ? h`<li class="paso comida"><time>${p.hora}</time><p>${p.nombre}</p></li>` : h`<li class="paso">${p.traslado ? h`<p class="via">${p.traslado.minutos} min ${p.traslado.modo}</p>` : ''}<time>${p.hora}</time><div><h3>${p.nombre}${p.imprescindible ? h`<span class="clave">Imprescindible</span>` : ''}</h3><p class="gris">${p.barrio}, ${p.minutos < 60 ? `${p.minutos} min` : duracion(p.minutos).replace(' h 00', ' h')}. ${p.consejo}</p></div><button data-quitar="${p.id}" aria-label="Quitar ${p.nombre}">Quitar</button></li>`)}</ol>${d.mapa ? h`<a class="boton" href="${d.mapa}" target="_blank" rel="noopener">Ver la ruta en Google Maps</a>` : ''}` : h`<p class="gris">${i ? 'Sin planes: día de viaje.' : 'Llegas tarde: descansa para mañana.'}</p>`}</article>`)}</div>
    <aside style="display:grid;gap:22px;align-content:start"><div class="panel"><h3>Antes de ir</h3>${r.consejos.map(c => h`<p style="margin-top:8px">${c}</p>`)}<p style="margin-top:8px" class="gris chico">Los horarios son orientativos. Confirma aperturas, festivos y entradas en cada web oficial.</p></div>
    ${r.sobran.length ? h`<div><h3>Si te sobra tiempo</h3><ul style="margin-top:8px">${r.sobran.slice(0, 8).map(s => h`<li style="padding:7px 0;border-top:2px solid var(--raya)"><b>${s.nombre}</b> <span class="gris">${s.barrio}</span></li>`)}</ul></div>` : ''}
    <div class="acciones"><button id="copiar">Copiar itinerario</button>${window.API_LOCAL ? '' : h`<button id="compI">Compartir</button>`}${S.sin.size ? h`<button id="todo">Recuperar lo quitado (${S.sin.size})</button>` : ''}</div></aside></section>`);
  $$('[data-quitar]').forEach(b => b.onclick = () => { S.sin.add(b.dataset.quitar); traerPlan(); });
  $('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(textoPlan(r, q)); decir('Copiado', 'Pégalo en el grupo del viaje.'); } catch { decir('No se pudo copiar', 'El navegador no lo permite.'); } };
  if ($('#compI')) $('#compI').onclick = () => compartir(`${r.nombre} en ${plural(q.dias, 'día')}`); if ($('#todo')) $('#todo').onclick = () => { S.sin = new Set(); traerPlan(); };
}

/* Navegación */
const VISTAS = { vuelos: verVuelos, explorar: verExplorar, favoritos: verFavoritos, itinerario: verItinerario };
function ir(v, inicio) {
  vista = v; $$('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('#ventana').open && $('#ventana').close();
  VISTAS[v](); if (!inicio) { scrollTo(0, 0); $('#vista').focus({ preventScroll: true }); }
}
function deUrl() {
  const p = Object.fromEntries(new URLSearchParams(location.search)), f = x => /^\d{4}-\d\d-\d\d$/.test(x ?? '') ? x : null, c = x => /^[A-Z]{3}$/.test(x ?? '') ? x : null;
  if (p.v === 'vuelos' && c(p.de) && c(p.a)) S.vuelos = { de: p.de, a: p.a, ida: f(p.ida) ?? porDefecto().ida, vuelta: f(p.vuelta), directo: p.directo === '1' };
  if (p.v === 'explorar' && c(p.de) && /^\d{4}-\d\d$/.test(p.mes ?? '')) S.explorar = { de: p.de, mes: p.mes, max: p.max ?? '' };
  if (p.v === 'itinerario' && estado.guias.some(g => g.codigo === p.ciudad)) { S.itinerario = { ciudad: p.ciudad, dias: Math.min(7, Math.max(1, +p.dias || 3)), desde: f(p.desde), llegada: p.llegada ?? 'manana', salida: p.salida ?? 'tarde', ritmo: p.ritmo ?? 'normal' }; S.sin = new Set((p.sin ?? '').split(',').filter(Boolean)); }
  return Object.hasOwn(VISTAS, p.v) ? p.v : 'vuelos';
}
async function arrancar() {
  $$('nav button').forEach(b => b.onclick = () => ir(b.dataset.v)); if (window.API_LOCAL) $('.marca').onclick = e => { e.preventDefault(); ir('vuelos'); };
  const [e, a] = await Promise.all([pedir('GET', '/estado').catch(() => estado), window.API_LOCAL ? {} : fetch('/aerolineas.json').then(r => r.json()).catch(() => ({}))]);
  estado = { ...estado, ...e }; aerolineas = { ...a, ...e.aerolineas }; contador(estado.sinLeer ?? 0); $('#demo').hidden = !estado.demo;
  pinta($('#pie'), h`<p>Bajavuelo compara precios; no vende billetes. ${estado.demo ? '' : 'Algunos enlaces son de afiliado: si compras, podemos recibir una comisión y a ti te cuesta lo mismo. '}Guardamos tus favoritos sin pedir nombre ni correo, con una cookie necesaria para reconocer este navegador.</p><button id="borrar">Borrar mis datos</button>`);
  $('#borrar').onclick = async () => { try { await pedir('DELETE', '/datos'); const s = await navigator.serviceWorker?.getRegistration?.().then(r => r?.pushManager.getSubscription()).catch(() => null); await s?.unsubscribe(); try { localStorage.clear(); } catch { /* nada */ } contador(0); decir('Datos borrados', 'Ya no seguimos ningún viaje tuyo.'); ir('vuelos'); } catch (x) { decir('No se pudieron borrar', x.message); } };
  ir(deUrl(), true);
}
arrancar();
