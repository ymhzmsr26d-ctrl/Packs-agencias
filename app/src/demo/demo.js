// Demo comercial: el mismo código del pack funcionando dentro del navegador, con un reloj que se puede adelantar.
import { validarConfig } from '../nucleo/config.js';
import { Memoria } from '../nucleo/almacen.js';
import { Servicio } from '../nucleo/servicio.js';
import { Chatbot } from '../nucleo/chatbot.js';
import { PLANTILLAS } from '../nucleo/plantillas.js';
import { fechaCorta, fechaDe, horaDe, sumarDias } from '../nucleo/tiempo.js';
import { cuerpoWeb, textoLegal } from '../web/paginas.js';
import { iniciarWeb } from '../../publico/web.js';
import { montarPanel } from '../../publico/panel.js';

const { ficha, imagenes } = window.PACK_DEMO, cfg = validarConfig(ficha), Z = cfg.zonaHoraria;
const $ = s => document.querySelector(s), nodo = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
let desfase = 0;
const bd = new Memoria(), s = new Servicio({ cfg, almacen: bd, ahora: () => Date.now() + desfase }), bot = new Chatbot(s);
const YO = '34612345678';
let sesion = {};

// ── El móvil de la paciente ──
const hilo = $('#d-hilo');
const bajar = () => { hilo.scrollTop = hilo.scrollHeight; };
const reloj = () => { $('#d-reloj').textContent = horaDe(s.ahora(), Z); $('#d-fecha').textContent = fechaCorta(fechaDe(s.ahora(), Z)); };
const globo = (t, mio) => { hilo.append(nodo('div', `globo${mio ? ' mio' : ''}`, t)); bajar(); };
const quitarOpciones = () => hilo.querySelectorAll('.opciones').forEach(o => o.remove());
function opciones(lista) {
  const c = nodo('div', 'opciones');
  for (const o of lista) { const b = nodo('button', '', o.titulo); b.type = 'button'; if (o.desc) b.append(nodo('small', '', o.desc)); b.onclick = () => o.id ? decir({ opcion: o.id }, o.titulo) : (b.disabled = true, b.textContent = 'Aquí se abre Google'); c.append(b); }
  if (lista.length) hilo.append(c);
  bajar();
}
function decir(e, visto) {
  quitarOpciones();
  if (visto) globo(visto, true);
  s.anotar(YO, 'entra', visto);
  const atendida = s.atendidoPorPersona(YO) && !e.opcion && !/^men[uú]$/i.test(visto.trim());
  if (!atendida) {
    const r = bot.responder(sesion, { ...e, telefono: YO });
    sesion = r.sesion;
    r.respuestas.forEach((x, i) => { globo(x.texto); s.anotar(YO, 'sale', x.texto); if (i === r.respuestas.length - 1) opciones(x.opciones); });
  }
  enviar();
}
function enviar() {
  for (const m of s.pendientes()) {
    const no = s.motivoDescarte(m);
    bd.cambiar('mensajes', m.id, no ? { estado: 'descartado', error: no } : { estado: 'enviado', enviadoEn: s.ahora() });
    if (no || m.telefono !== YO) continue;
    const p = PLANTILLAS[m.tipo], { cargas } = JSON.parse(m.datos);
    quitarOpciones(); globo(m.texto); s.anotar(YO, 'sale', m.texto);
    opciones(p.enlace ? [{ titulo: p.enlace }] : p.botones.map(([titulo, k], i) => ({ titulo, id: cargas[i] ?? k })));
  }
  pintarPasos();
}
const miCita = () => bd.todos('citas', { telefono: YO, estado: { en: ['confirmada'] } }, { orden: 'creada', desc: true, limite: 1 })[0];
const siguiente = () => { const c = miCita(); return c && bd.todos('mensajes', { ref: c.id, estado: 'pendiente' }, { orden: 'enviarEn' }).find(m => m.tipo !== 'revision'); };
const ACCION = { recordatorio1: 'Adelantar al día antes', recordatorio2: 'Adelantar a 2 h antes', resena: 'Adelantar a después de la cita' };
function pintarPasos() {
  const c = miCita(), hechos = new Set(c ? ['reserva', 'confirmacion', ...bd.todos('mensajes', { ref: c.id, estado: 'enviado' }).map(m => m.tipo)] : []);
  document.querySelectorAll('.d-pasos li').forEach(l => l.classList.toggle('ya', hechos.has(l.dataset.p)));
  const m = siguiente(), b = $('#d-avanzar');
  b.disabled = !!c && !m; b.textContent = !c ? 'Reservar por mí' : m ? ACCION[m.tipo] : 'Recorrido completo';
  reloj();
}
function saltar(ms) {
  desfase += Math.max(0, ms - s.ahora());
  const n = horaDe(s.ahora(), Z);
  quitarOpciones(); hilo.append(nodo('span', 'd-salto', `${fechaCorta(fechaDe(s.ahora(), Z))}, ${n}`));
  enviar();
}
const libre = (t, dias, horas) => { const d = s.dias(t, 14).filter(x => x.fecha >= sumarDias(s.hoy(), dias)); for (const x of d) { const h = s.huecos(t, x.fecha); const y = h.find(q => q.hora >= horas) ?? h[0]; if (y) return y.inicio; } };
$('#d-avanzar').onclick = () => {
  const m = siguiente();
  if (m) return saltar(m.enviarEn);
  const d = s.dias('limpieza-facial', 5).find(x => x.fecha > sumarDias(s.hoy(), 1)) ?? s.dias('limpieza-facial', 1)[0], h = s.huecos('limpieza-facial', d.fecha), y = h[Math.min(3, h.length - 1)];
  decir({ texto: `Quiero una limpieza facial el ${+d.fecha.slice(8)}/${+d.fecha.slice(5, 7)}` }, `Quiero una limpieza facial el ${+d.fecha.slice(8)}/${+d.fecha.slice(5, 7)}`);
  decir({ opcion: `hora:${y.inicio}` }, y.hora);
  if (sesion.paso === 'nombre') decir({ texto: 'Marta Ruiz' }, 'Marta Ruiz'); else decir({ opcion: 'mismo' }, 'Sí');
  decir({ opcion: 'confirmar' }, 'Confirmar cita');
};
$('#d-lead').onclick = () => { s.entraLead({ nombre: 'Marta Ruiz', telefono: YO, tratamiento: 'laser-piernas', origen: 'meta-ads', campana: 'Láser enero', marketing: true }); enviar(); };
$('#d-espera').onclick = () => {
  const i = libre('peeling', 2, '17:00'), otra = i && s.reservar({ tratamiento: 'peeling', inicio: i, nombre: 'Olga Pons', telefono: '688000001', canal: 'panel' });
  if (!otra) return;
  for (const e of bd.todos('espera', { telefono: YO })) bd.cambiar('espera', e.id, { estado: 'cerrada' });
  s.apuntarEspera({ tratamiento: 'peeling', nombre: 'Marta Ruiz', telefono: YO }); s.cancelar(otra.id); enviar();
};
$('#d-otra').onclick = () => { for (const c of s.citasDe(YO)) s.cancelar(c.id); for (const t of ['citas', 'mensajes', 'espera', 'leads', 'avisos', 'conversacion']) bd.t[t] = bd.t[t].filter(x => x.telefono !== YO); sesion = {}; hilo.replaceChildren(); empezar(); pintarPasos(); };
$('#d-form').onsubmit = e => { e.preventDefault(); const c = $('#d-texto'), t = c.value.trim(); if (!t) return; c.value = ''; decir({ texto: t }, t); };
const empezar = () => { const h = bot.saludo(); globo(h.texto); opciones(h.opciones); };

// ── Agenda de ejemplo ──
function sembrar() {
  const G = [['Lucía Marín', 'laser-piernas', 1, '10:00', 'chat'], ['Carmen Vidal', 'valoracion', 1, '11:00', 'whatsapp'], ['Rosa Bosch', 'limpieza-facial', 1, '12:00', 'web'], ['Javier Lloret', 'arrugas-expresion', 1, '17:00', 'whatsapp'], ['Elena Gil', 'radiofrecuencia', 1, '18:00', 'panel'], ['Pilar Sanz', 'laser-axilas', 2, '10:30', 'web'], ['Andrea Mora', 'peeling', 2, '12:00', 'chat'], ['Inés Roca', 'acido-hialuronico', 3, '11:00', 'whatsapp']];
  G.forEach(([nombre, tratamiento, dias, hora, canal], i) => { try { const inicio = libre(tratamiento, dias, hora); if (inicio) { const c = s.reservar({ nombre, tratamiento, inicio, telefono: `6990000${10 + i}`, canal }); if (i % 3 === 0) s.confirmarAsistencia(c.id); } } catch { /* día sin hueco */ } });
  s.entraLead({ nombre: 'Teresa Font', telefono: '699000031', tratamiento: 'laser-axilas', origen: 'meta-ads', campana: 'Láser enero' });
  s.entraLead({ nombre: 'Lucía Marín', telefono: '699000010', tratamiento: 'laser-piernas', origen: 'meta-ads', campana: 'Láser enero' });
  bd.cambiar('leads', bd.uno('leads', { telefono: '34699000010' }).id, { estado: 'reservado' });
  s.pedirAtencion({ nombre: 'Ana Belda', telefono: '699000032', texto: '¿Puedo hacerme el peeling si tomo medicación para el acné?', canal: 'web' });
}

// ── Web y panel ──
const espera = f => new Promise((si, no) => { try { si(f()); } catch (e) { no(e); } });
const corta = h => h.map(x => ({ hora: x.hora, inicio: x.inicio }));
let sesionWeb = {};
const apiWeb = {
  dias: t => espera(() => s.dias(t, 14)), huecos: (t, f) => espera(() => corta(s.huecos(t, f))),
  reservar: d => espera(() => { const c = s.reservar({ ...d, canal: 'web' }); enviar(); return { cuando: s.cuando(c.inicio), codigo: c.codigo, enlace: '#' }; }),
  chat: d => espera(() => { if (!d.texto && !d.opcion) return { sesion: 'x', respuestas: [bot.saludo()] }; const r = bot.responder(sesionWeb, d); sesionWeb = r.sesion; enviar(); return { sesion: 'x', respuestas: r.respuestas }; }),
};
const web = $('#v-web'), panel = $('#v-panel');
web.innerHTML = cuerpoWeb(cfg, { imagen: n => imagenes[n], legal: p => `#legal-${p}` });
const w = iniciarWeb(web, apiWeb, { clinica: cfg.nombre, enlaces: false });
web.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#legal-"]'); if (!a) return;
  e.preventDefault();
  const [t, h] = textoLegal(cfg, { 'aviso-legal': 'aviso' }[a.hash.slice(7)] ?? a.hash.slice(7)), d = nodo('dialog', 'd-legal'), b = nodo('button', 'boton', 'Cerrar');
  d.innerHTML = `<h1>${t}</h1>${h}`; b.onclick = () => d.close(); d.onclose = () => d.remove(); d.append(b); web.append(d); d.showModal();
});
let p;
const apiP = { datos: f => espera(() => ({ ...s.panel(f || undefined), simulado: false })), huecos: (t, f) => espera(() => corta(s.huecos(t, f))), persona: t => espera(() => s.exportarPersona(t)),
  accion: d => espera(() => { if (d.accion === 'responder') { const a = bd.uno('avisos', { id: d.id }); s.anotar(a.telefono, 'sale', d.texto); if (a.telefono === YO) { quitarOpciones(); globo(d.texto); } return; } if (!s.accion(d)) throw new Error('Esa cita ya no se puede cambiar.'); enviar(); }) };

// ── Números ──
const eur = n => `${Math.round(n).toLocaleString('es-ES')} €`;
const COSTE_CITA = 3 * 0.0166 + 0.0585;
function numeros() {
  const v = Object.fromEntries([...document.querySelectorAll('#d-calc input')].map(i => [i.name, +i.value]));
  $('#o-citas').textContent = v.citas; $('#o-precio').textContent = eur(v.precio); $('#o-aus').textContent = `${v.aus} %`; $('#o-red').textContent = `${v.red} %`; $('#o-cuota').textContent = eur(v.cuota);
  const salvadas = v.citas * v.aus / 100 * v.red / 100, ingresos = salvadas * v.precio, msj = v.citas * COSTE_CITA;
  $('#r-total').textContent = eur(ingresos - v.cuota - msj);
  $('#r-lista').replaceChildren(...[['Se pierden hoy por ausencias', eur(v.citas * v.aus / 100 * v.precio)], ['Citas recuperadas al mes', salvadas.toLocaleString('es-ES', { maximumFractionDigits: 1 })], ['Ingresos recuperados', eur(ingresos)], ['Cuota mensual', `– ${eur(v.cuota)}`], ['Mensajes de WhatsApp (aprox.)', `– ${eur(msj)}`]].map(([a, b]) => { const d = nodo('div'); d.append(nodo('dt', '', a), nodo('dd', '', b)); return d; }));
}
$('#d-calc').addEventListener('input', numeros);

function ver(cual) {
  document.querySelectorAll('.d-vista').forEach(x => { x.hidden = x.id !== `v-${cual}`; });
  document.querySelectorAll('.d-barra button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === cual));
  scrollTo(0, 0);
  if (cual === 'panel') { const c = bd.todos('citas', { estado: 'confirmada', inicio: { desde: s.ahora() - 3 * 3_600_000 } }, { orden: 'inicio', limite: 1 })[0], f = c ? fechaDe(c.inicio, Z) : ''; if (p) p.ir(f); else p = montarPanel(panel, apiP, { refresco: 0, fechaInicial: f }); }
  if (cual === 'web') w.reserva.refrescar();
  if (cual === 'movil') bajar();
}
document.querySelectorAll('.d-barra button').forEach(b => { b.onclick = () => ver(b.dataset.v); });
sembrar(); enviar(); empezar(); pintarPasos(); numeros(); setInterval(reloj, 15_000);
