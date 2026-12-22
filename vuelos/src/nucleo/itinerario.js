import { GUIAS } from './guias.js';
import { ErrorUsuario, diaSemana, esFecha, km, sumarDias } from './util.js';

const CAMPOS = ['nombre', 'barrio', 'lat', 'lon', 'horas', 'prioridad', 'momento', 'cierra', 'consejo'];
const RITMOS = { tranquilo: .72, normal: 1, intenso: 1.3 };
const SEPARACION = 1.7; // km a partir de los que compensa dejar un sitio para otro día
export const idSitio = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hora = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const redondo = m => Math.ceil(m / 5) * 5;
const punto = s => [s.lat, s.lon];
export const guiasDisponibles = () => Object.entries(GUIAS).map(([codigo, g]) => ({ codigo, nombre: g.nombre }));

export function traslado(a, b) {
  const d = km(punto(a), punto(b)) * 1.3; // las calles no van en línea recta
  return d <= 2 ? { modo: 'a pie', minutos: Math.max(2, Math.round(d / 4.6 * 60)) } : { modo: 'en transporte', minutos: Math.round((14 + d * 3.2) / 5) * 5 };
}
const mapa = l => l.length > 1 ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api: 1, travelmode: 'walking', origin: punto(l[0]).join(), destination: punto(l.at(-1)).join(), ...(l.length > 2 ? { waypoints: l.slice(1, -1).map(s => punto(s).join()).join('|') } : {}) })}` : null;

// llegada y salida: 'manana' | 'tarde' | 'noche' (la hora a la que estás en la ciudad o a la que te tienes que ir)
export function planificar({ ciudad, dias, desde, ritmo = 'normal', llegada = 'manana', salida = 'tarde', sin = [] }) {
  const g = GUIAS[ciudad]; if (!g) throw new ErrorUsuario('Todavía no hay guía para esa ciudad.', 404);
  dias = Number(dias); if (!Number.isInteger(dias) || dias < 1 || dias > 7) throw new ErrorUsuario('El itinerario puede tener de 1 a 7 días.');
  if (desde && !esFecha(desde)) throw new ErrorUsuario('La fecha no es válida.');
  const factor = RITMOS[ritmo] ?? 1, fuera = new Set(sin);
  const sitios = g.sitios.map(f => Object.fromEntries(CAMPOS.map((k, i) => [k, f[i]]))).map(s => ({ ...s, id: idSitio(s.nombre) })).filter(s => !fuera.has(s.id));

  const plan = Array.from({ length: dias }, (_, i) => {
    const fecha = desde ? sumarDias(desde, i) : null, primero = i === 0, ultimo = i === dias - 1;
    let m = 4 * factor, t = 4.25 * factor, n = true;
    if (primero && llegada === 'manana') m = 2 * factor;
    if (primero && llegada === 'tarde') { m = 0; t = 2 * factor; }
    if (primero && llegada === 'noche') { m = t = 0; n = false; }
    if (ultimo && salida === 'manana') { m = t = 0; n = false; }
    if (ultimo && salida === 'tarde') { t = 0; n = false; }
    if (ultimo && salida === 'noche') { t = Math.min(t, 3 * factor); n = false; }
    return { fecha, semana: fecha ? diaSemana(fecha) : null, libre: { m, t }, noche: n, entero: m >= 2.8 && t >= 2.9, m: [], t: [], n: [], excursion: null };
  });
  const abre = (s, d) => d.semana === null || !s.cierra.includes(d.semana);
  const puestos = d => [...d.m, ...d.t];

  // Excursiones: una a partir de 4 días y otra a partir de 6, en días completos que no sean el primero ni el último.
  const excursiones = sitios.filter(s => s.momento === 'x').sort((a, b) => a.prioridad - b.prioridad);
  for (let q = dias >= 6 ? 2 : dias >= 4 ? 1 : 0; q > 0 && excursiones.length;) {
    const s = excursiones.shift(), d = plan.slice(1, -1).filter(d => !d.excursion && d.entero && abre(s, d)).at(-1);
    if (d) { d.excursion = s; d.libre = { m: 0, t: 0 }; q--; }
  }

  // Reparto: primero lo imprescindible; cada sitio va al día que ya tiene algo cerca y en el que está abierto.
  const sobran = [];
  for (const s of sitios.filter(s => !'xn'.includes(s.momento) || s.momento === '').sort((a, b) => a.prioridad - b.prioridad)) {
    let mejor = null;
    for (const d of plan) {
      if (!abre(s, d)) continue;
      for (const p of s.momento ? [s.momento] : ['m', 't']) {
        if (d.libre[p] < s.horas * .9) continue;
        const l = puestos(d), coste = l.length ? Math.min(...l.map(x => km(punto(x), punto(s)))) : SEPARACION;
        if (!mejor || coste < mejor.coste - .01) mejor = { d, p, coste };
      }
    }
    if (mejor && (mejor.coste < 4.5 || s.prioridad < 3)) { mejor.d[mejor.p].push(s); mejor.d.libre[mejor.p] -= s.horas + .25; } else sobran.push(s);
  }

  // Orden dentro de cada tramo: siempre al más cercano.
  const ordenar = (l, inicio) => { const r = [], q = [...l]; let a = inicio; while (q.length) { const i = a ? q.reduce((b, s, j) => km(punto(a), punto(s)) < km(punto(a), punto(q[b])) ? j : b, 0) : 0; a = q.splice(i, 1)[0]; r.push(a); } return r; };
  const noches = sitios.filter(s => s.momento === 'n'), menu = [...g.comer], salidaPlan = [];
  plan.forEach((d, i) => {
    const pasos = []; let previo = null, reloj;
    const poner = (s, limite) => {
      const t = previo ? traslado(previo, s) : null; if (t) reloj = redondo(reloj + t.minutos);
      pasos.push({ tipo: 'sitio', id: s.id, hora: hora(reloj), nombre: s.nombre, barrio: s.barrio, minutos: Math.round(s.horas * 60), consejo: s.consejo, imprescindible: s.prioridad === 1, traslado: t, lat: s.lat, lon: s.lon });
      reloj = redondo(reloj + s.horas * 60); previo = s; return limite;
    };
    const comida = () => { if (menu.length) pasos.push({ tipo: 'comida', hora: hora(Math.max(reloj ?? 0, 13 * 60)), nombre: `Comida. Para probar: ${menu.shift()}` }); };
    if (d.excursion) { reloj = 9 * 60; poner(d.excursion); previo = null; }
    else {
      const m = ordenar(d.m), t = ordenar(d.t, m.at(-1));
      if (m.length) { reloj = i === 0 && llegada === 'manana' ? 11 * 60 + 30 : factor > 1 ? 9 * 60 : 9 * 60 + 30; m.forEach(s => poner(s)); comida(); reloj = Math.max(reloj + 60, 14 * 60 + 30); }
      if (t.length) { reloj ??= i === 0 && llegada === 'tarde' ? 17 * 60 : 15 * 60;
        // Si con los traslados se hace tarde, el sitio pasa a «si te sobra tiempo»: a esas horas casi todo ha cerrado.
        for (const s of t) { if (reloj + (previo ? traslado(previo, s).minutos : 0) + s.horas * 60 > 19 * 60 + 45) sobran.push(s); else poner(s); }
      }
    }
    if (d.noche) {
      const c = noches.filter(s => abre(s, d)); if (c.length) {
        const s = c.sort((a, b) => a.prioridad - b.prioridad || (previo ? km(punto(previo), punto(a)) - km(punto(previo), punto(b)) : 0))[0]; noches.splice(noches.indexOf(s), 1);
        reloj = Math.max(reloj ?? 0, 20 * 60 + 30); poner(s);
      }
    }
    const barrios = [...new Set(pasos.filter(p => p.tipo === 'sitio').map(p => p.barrio))], enMapa = pasos.filter(p => p.lat);
    salidaPlan.push({ fecha: d.fecha, titulo: d.excursion ? d.excursion.nombre : barrios.slice(0, 2).join(' y ') || (i === dias - 1 ? 'Vuelta a casa' : 'Llegada'), pasos, mapa: d.excursion ? null : mapa(enMapa) });
  });
  return { ciudad, nombre: g.nombre, consejos: [g.entrada, g.centro].filter(Boolean), dias: salidaPlan, sobran: sobran.sort((a, b) => a.prioridad - b.prioridad).map(s => ({ id: s.id, nombre: s.nombre, barrio: s.barrio, consejo: s.consejo })) };
}
