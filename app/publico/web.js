// Interactividad de la web: reserva, chat y consentimiento del píxel.
// `iniciarWeb` recibe la API: la real por HTTP o la simulada de la demo.
const pedir = async (ruta, datos) => {
  const r = await fetch(ruta, datos && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No hay conexión. Inténtalo de nuevo.'), { codigo: j.codigo });
  return j;
};
export const apiHttp = {
  dias: t => pedir(`/api/dias?tratamiento=${encodeURIComponent(t)}`),
  huecos: (t, f) => pedir(`/api/huecos?tratamiento=${encodeURIComponent(t)}&fecha=${f}`),
  reservar: d => pedir('/api/reservas', d),
  chat: d => pedir('/api/chat', d),
};
const el = (etiqueta, props = {}, ...hijos) => { const e = document.createElement(etiqueta); for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...hijos); return e; };

export function iniciarWeb(raiz, api, { clinica = '', alReservar = () => {}, soloChat = false, enlaces = true } = {}) {
  const chat = crearChat(raiz, api, { clinica, soloChat, enlaces });
  raiz.querySelectorAll('[data-abrir-chat]').forEach(b => b.addEventListener('click', () => chat.abrir()));
  const form = raiz.querySelector('[data-reserva]');
  if (form) return { chat, reserva: crearReserva(raiz, form, api, { alReservar, enlaces }) };
  return { chat };
}

function crearReserva(raiz, form, api, { alReservar, enlaces }) {
  const $ = s => form.querySelector(s), trat = $('#r-trat'), dias = $('[data-dias]'), horas = $('[data-horas]'), fallo = $('[data-fallo]');
  let fecha = '', inicio = 0, turno = 0;
  const mal = t => { fallo.textContent = t; fallo.hidden = !t; };
  const marcar = (caja, b) => caja.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  async function verDias(quiero) {
    const n = ++turno; fecha = ''; inicio = 0; horas.replaceChildren('Elige primero un día.'); dias.replaceChildren('Buscando huecos…');
    try {
      const d = await api.dias(trat.value);
      if (n !== turno) return;
      if (!d.length) return dias.replaceChildren('No quedan huecos. Escribe al asistente y te avisamos cuando se libere uno.');
      dias.replaceChildren(...d.slice(0, 10).map(x => { const b = el('button', { type: 'button', textContent: x.texto, 'aria-pressed': 'false' }); b.dataset.f = x.fecha; b.onclick = () => { marcar(dias, b); verHoras(x.fecha); }; return b; }));
      const f = quiero?.fecha ?? d[0].fecha, b = dias.querySelector(`[data-f="${f}"]`);
      if (b) { marcar(dias, b); await verHoras(f, quiero?.inicio); }
    } catch (e) { if (n === turno) dias.replaceChildren(e.message); }
  }
  async function verHoras(f, quiero) {
    const n = ++turno; fecha = f; inicio = 0; horas.replaceChildren('Buscando horas…');
    try {
      const h = await api.huecos(trat.value, f);
      if (n !== turno) return;
      horas.replaceChildren(...(h.length ? h.map(x => { const b = el('button', { type: 'button', textContent: x.hora, 'aria-pressed': String(x.inicio === quiero) }); if (x.inicio === quiero) inicio = quiero; b.onclick = () => { marcar(horas, b); inicio = x.inicio; mal(''); }; return b; }) : ['Ya no quedan horas ese día.']));
    } catch (e) { if (n === turno) horas.replaceChildren(e.message); }
  }
  trat.addEventListener('change', () => verDias());
  const elegir = (t, quiero) => { trat.value = t; raiz.querySelector('#reservar').scrollIntoView(); return verDias(quiero); };
  raiz.querySelectorAll('[data-tratamiento]').forEach(b => b.addEventListener('click', () => elegir(b.dataset.tratamiento)));
  form.addEventListener('submit', async e => {
    e.preventDefault(); mal('');
    const d = { tratamiento: trat.value, inicio, nombre: $('#r-nombre').value, telefono: $('#r-tel').value, privacidad: $('#r-priv').checked, marketing: $('#r-mark').checked };
    if (!inicio) return mal('Elige un día y una hora.');
    if (d.nombre.trim().length < 2) { $('#r-nombre').focus(); return mal('Escribe tu nombre.'); }
    if (!d.telefono.trim()) { $('#r-tel').focus(); return mal('Escribe tu móvil: ahí te llega la confirmación.'); }
    if (!d.privacidad) return mal('Falta aceptar la política de privacidad.');
    const b = $('[type=submit]'); b.disabled = true;
    try {
      const r = await api.reservar(d);
      const caja = el('div', { className: 'hecho', tabIndex: -1 }, el('h3', { textContent: 'Cita confirmada' }), el('p', { textContent: `${trat.selectedOptions[0].textContent.split(' · ')[0]}, ${r.cuando}.` }), el('p', { textContent: `Código: ${r.codigo}. Te lo hemos enviado por WhatsApp.` }));
      if (enlaces) caja.append(el('a', { className: 'boton', href: r.enlace, textContent: 'Ver mi cita y añadirla al calendario' }));
      else { const otra = el('button', { type: 'button', className: 'boton', textContent: 'Reservar otra' }); otra.onclick = () => { caja.replaceWith(form); form.reset(); verDias(); }; caja.append(otra); }
      form.replaceWith(caja); caja.focus(); alReservar();
    } catch (err) { mal(err.message); if (err.codigo === 'ocupado') verHoras(fecha); }
    b.disabled = false;
  });
  // Los tres primeros huecos de la valoración, a la vista desde la portada.
  async function proximos() {
    const caja = raiz.querySelector('[data-proximos]'), t = trat.options[0]?.value;
    if (!caja || !t) return;
    try {
      const d = (await api.dias(t)).slice(0, 3), r = await Promise.all(d.map(async x => ({ ...x, h: (await api.huecos(t, x.fecha))[0] })));
      const botones = r.filter(x => x.h).map(x => { const b = el('button', { type: 'button', textContent: `${x.texto}, ${x.h.hora}` }); b.onclick = () => elegir(t, { fecha: x.fecha, inicio: x.h.inicio }); return b; });
      caja.querySelector('div').replaceChildren(...botones); caja.hidden = !botones.length;
    } catch { /* la portada funciona igual sin esta ayuda */ }
  }
  verDias(); proximos();
  return { refrescar() { proximos(); if (form.isConnected && !inicio) verDias(); } };
}

export function crearChat(raiz, api, { clinica, soloChat, enlaces }) {
  let sesion = ''; try { sesion = sessionStorage.getItem('chat') ?? ''; } catch { /* modo privado */ }
  const hilo = el('div', { className: 'chat-hilo', role: 'log', 'aria-live': 'polite' }), campo = el('input', { id: 'chat-texto', placeholder: 'Escribe aquí', autocomplete: 'off', maxLength: 500, 'aria-label': 'Mensaje para el asistente' });
  const form = el('form', {}, campo, el('button', { className: 'boton', type: 'submit', textContent: 'Enviar' })), cerrar = el('button', { type: 'button', textContent: '×', 'aria-label': 'Cerrar chat' });
  const cab = el('header', {}, el('div', {}, el('strong', { textContent: clinica }), el('small', { textContent: 'Asistente automático · responde al momento' })));
  if (!soloChat) cab.append(cerrar);
  const caja = el('section', { className: 'chat', hidden: !soloChat, 'aria-label': 'Asistente de citas' }, cab, hilo, form, el('p', { className: 'chat-nota', textContent: 'No envíes informes ni datos médicos por aquí.' }));
  const boton = el('button', { className: 'chat-boton', type: 'button', textContent: 'Pide cita por chat', 'aria-expanded': 'false' });
  raiz.append(caja); if (!soloChat) raiz.append(boton);
  let empezado = false, esperando = false;
  const bajar = () => { hilo.scrollTop = hilo.scrollHeight; };
  const globo = (t, mio) => { const g = el('div', { className: `globo${mio ? ' mio' : ''}`, textContent: t }); hilo.append(g); bajar(); return g; };
  async function enviar(d, visto) {
    if (esperando) return;
    esperando = true;
    hilo.querySelectorAll('.opciones').forEach(o => o.remove());
    if (visto) globo(visto, true);
    const puntos = globo('…');
    try {
      const r = await api.chat({ sesion, ...d });
      sesion = r.sesion; try { sessionStorage.setItem('chat', sesion); } catch { /* sin almacenamiento, el chat sigue */ }
      puntos.remove();
      for (const m of r.respuestas) {
        const g = globo(m.texto);
        if (m.enlace && enlaces) g.append(el('a', { href: m.enlace.url, target: '_blank', rel: 'noopener', textContent: m.enlace.texto }));
        if (m.opciones?.length && m === r.respuestas.at(-1)) hilo.append(el('div', { className: 'opciones' }, ...m.opciones.map(o => { const b = el('button', { type: 'button' }, o.titulo); if (o.desc) b.append(el('small', { textContent: o.desc })); b.onclick = () => enviar({ opcion: o.id }, o.titulo); return b; })));
      }
      bajar();
    } catch (e) { puntos.textContent = e.message; }
    esperando = false;
  }
  const abrir = () => { caja.hidden = false; boton.hidden = true; boton.setAttribute('aria-expanded', 'true'); if (!empezado) { empezado = true; enviar({}); } if (matchMedia('(min-width:641px)').matches) campo.focus(); };
  boton.onclick = abrir;
  cerrar.onclick = () => { caja.hidden = true; boton.hidden = false; boton.setAttribute('aria-expanded', 'false'); boton.focus(); };
  caja.addEventListener('keydown', e => { if (e.key === 'Escape' && !soloChat) cerrar.click(); });
  form.onsubmit = e => { e.preventDefault(); const t = campo.value.trim(); if (!t || esperando) return; campo.value = ''; enviar({ texto: t }, t); };
  if (soloChat) { empezado = true; enviar({}); }
  return { abrir };
}

function pixel(id) {
  const leer = () => { try { return localStorage.getItem('pixel'); } catch { return 'no'; } }, guardar = v => { try { localStorage.setItem('pixel', v); } catch { /* se preguntará otra vez */ } };
  const cargar = () => {
    const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); };
    window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    document.head.append(el('script', { async: true, src: 'https://connect.facebook.net/es_ES/fbevents.js' }));
    fbq('set', 'autoConfig', false, id); fbq('init', id); fbq('track', 'PageView');
  };
  if (leer() === 'si') return cargar();
  if (leer() === 'no') return;
  const caja = el('div', { className: 'consentir', role: 'dialog', 'aria-label': 'Cookies' }, el('p', { textContent: '¿Nos dejas medir si nuestros anuncios funcionan? Usamos el píxel de Meta y nunca le decimos qué tratamiento reservas.' }));
  const no = el('button', { type: 'button', textContent: 'Rechazar' }), si = el('button', { type: 'button', textContent: 'Aceptar' });
  no.onclick = () => { guardar('no'); caja.remove(); }; si.onclick = () => { guardar('si'); caja.remove(); cargar(); };
  caja.append(el('div', {}, no, si)); document.body.append(caja);
}

if (document.body?.classList.contains('web') && !window.PACK_DEMO) {
  const b = document.body, hoja = b.classList.contains('hoja');
  if (b.dataset.pixel) pixel(b.dataset.pixel);
  // Al píxel solo se le dice que hubo una reserva: el tratamiento es un dato de salud.
  if (!hoja) iniciarWeb(b, apiHttp, { clinica: b.dataset.clinica, soloChat: b.classList.contains('solo-chat'), alReservar: () => window.fbq?.('track', 'Schedule') });
  b.querySelector('[data-revocar]')?.addEventListener('click', () => { try { localStorage.removeItem('pixel'); } catch { /* nada guardado */ } location.href = '/'; });
  const c = b.querySelector('[data-cancelar]');
  c?.addEventListener('click', async () => {
    if (!c.dataset.seguro) { c.dataset.seguro = 1; c.textContent = '¿Seguro? Pulsa otra vez para cancelar'; return; }
    c.disabled = true;
    try { await pedir(c.dataset.cancelar, {}); location.reload(); } catch { b.querySelector('[data-estado]').textContent = 'No se ha podido cancelar. Llámanos.'; }
  });
}
