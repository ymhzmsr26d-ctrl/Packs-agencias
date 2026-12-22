// Panel de recepción. `montarPanel` recibe la API: la real por HTTP o la de la demo.
const pedir = async (ruta, datos) => {
  const r = await fetch(ruta, datos && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No hay conexión con el servidor.'), { estado: r.status });
  return j;
};
export const apiPanel = {
  datos: f => pedir(`/panel/api/datos${f ? `?fecha=${f}` : ''}`),
  huecos: (t, f) => pedir(`/panel/api/huecos?tratamiento=${encodeURIComponent(t)}&fecha=${f}`),
  accion: d => pedir('/panel/api/accion', d),
  persona: t => pedir(`/panel/api/persona?telefono=${encodeURIComponent(t)}`),
  entrar: clave => pedir('/panel/entrar', { clave }), salir: () => pedir('/panel/salir', {}),
};
// Todo el texto entra con textContent: los nombres y mensajes los escribe cualquiera desde internet.
const el = (tag, p = {}, ...h) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(p)) if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...h.flat().filter(x => x != null && x !== false)); return e; };
const mueve = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const bonito = t => /^34\d{9}$/.test(t) ? `${t.slice(2, 5)} ${t.slice(5, 7)} ${t.slice(7, 9)} ${t.slice(9)}` : t;
const TIPOS = { confirmacion: 'Confirmación', recordatorio1: 'Recordatorio (día antes)', recordatorio2: 'Recordatorio (2 h antes)', resena: 'Petición de reseña', espera: 'Hueco libre', leadNuevo: 'Respuesta a anuncio', leadSeguimiento: 'Seguimiento de anuncio', revision: 'Próxima sesión' };
const CANAL = { web: 'web', chat: 'chat de la web', whatsapp: 'WhatsApp', panel: 'recepción', espera: 'lista de espera' };

export function montarPanel(raiz, api, { refresco = 20_000, fechaInicial = '' } = {}) {
  let d, fecha = fechaInicial, vista = 'agenda', nueva = false, reloj;
  const tosta = t => { raiz.querySelector('.p-tosta')?.remove(); const x = el('div', { className: 'p-tosta', role: 'status', textContent: t }); raiz.append(x); setTimeout(() => x.remove(), 3500); };
  const hacer = async (a, ok) => { try { await api.accion(a); if (ok) tosta(ok); await cargar(); return true; } catch (e) { tosta(e.message); return false; } };
  // Las acciones que no tienen vuelta atrás piden una segunda pulsación.
  const seguro = (texto, f) => { const b = el('button', { type: 'button', textContent: texto }); b.onclick = () => { if (b.dataset.s) return f(); b.dataset.s = 1; b.textContent = '¿Seguro?'; setTimeout(() => { delete b.dataset.s; b.textContent = texto; }, 3000); }; return b; };
  const boton = (texto, f, c = '') => el('button', { type: 'button', textContent: texto, className: c, onclick: f });
  const campo = (texto, input) => el('label', {}, texto, input);

  async function cargar() {
    try { d = await api.datos(fecha); } catch (e) { if (e.estado === 401) return entrar(); return tosta(e.message); }
    fecha = d.fecha; pintar();
  }
  function entrar() {
    clearInterval(reloj);
    const c = el('input', { type: 'password', autocomplete: 'current-password', required: true }), f = el('form', { className: 'p-entrar' }, el('h1', { textContent: 'Panel de la clínica' }), campo('Contraseña', c), el('button', { className: 'si', textContent: 'Entrar' }), el('p', { role: 'alert' }));
    f.onsubmit = async e => { e.preventDefault(); try { await api.entrar(c.value); arrancar(); } catch (x) { f.querySelector('[role=alert]').textContent = x.message; } };
    raiz.replaceChildren(f); c.focus();
  }

  const VISTAS = {
    agenda() {
      const m = d.metricas, cifra = (n, t) => el('div', {}, el('strong', { textContent: n }), el('span', { textContent: t }));
      const ir = n => { fecha = n; cargar(); };
      return [
        el('div', { className: 'p-cifras' }, cifra(m.reservasMes, 'reservas este mes'), cifra(m.fueraHorario, 'con la clínica cerrada'), cifra(m.ausencias == null ? '–' : `${m.ausencias} %`, 'no vinieron (30 días)'), cifra(`${m.ingresosPrevistos.toLocaleString('es-ES')} €`, 'en citas pendientes'), cifra(`${m.leadsReservados} de ${m.leadsMes}`, 'anuncios que ya reservaron')),
        el('div', { className: 'p-dia' }, el('h1', { textContent: `${d.esHoy ? 'Hoy, ' : ''}${d.titulo}` }), boton('Anterior', () => ir(mueve(fecha, -1))), !d.esHoy && boton('Hoy', () => ir('')), boton('Siguiente', () => ir(mueve(fecha, 1))), boton('Apuntar cita', () => { nueva = !nueva; pintar(); }, 'si')),
        nueva && formCita(),
        d.bloqueos.length ? el('ul', { className: 'p-lista' }, d.bloqueos.map(filaBloqueo)) : null,
        d.citas.length ? el('ul', { className: 'p-lista' }, d.citas.map(c => el('li', {},
          el('span', { className: 'p-hora' }, c.hora, el('small', { textContent: `hasta ${c.fin}` })),
          el('div', {}, el('strong', { textContent: c.nombre }), el('span', { className: 'p-sub', textContent: bonito(c.telefono) })),
          el('div', {}, c.tratamiento, el('span', { className: 'p-sub', textContent: `${c.profesional} · por ${CANAL[c.canal] ?? c.canal}` })),
          el('div', { className: 'acc' }, c.estado === 'ausente' ? el('span', { className: 'p-est mal', textContent: 'No vino' }) : c.estado === 'realizada' ? el('span', { className: 'p-est', textContent: 'Realizada' }) : c.asistencia === 'confirmada' ? el('span', { className: 'p-est ok', textContent: 'Confirma que viene' }) : null,
            c.empezada && c.estado !== 'ausente' && seguro('No vino', () => hacer({ accion: 'ausente', id: c.id }, 'Marcado. No se le pedirá reseña.')),
            !c.empezada && seguro('Cancelar', () => hacer({ accion: 'cancelar', id: c.id }, 'Cita cancelada. Avisamos a la lista de espera.')))))) : el('p', { className: 'p-vacio', textContent: 'No hay citas este día.' }),
      ];
    },
    atencion: () => [el('h1', { textContent: 'Piden hablar con una persona' }), d.avisos.length ? el('ul', { className: 'p-lista' }, d.avisos.map(a => {
      const t = el('input', { placeholder: 'Responder por WhatsApp', 'aria-label': `Responder a ${a.nombre || a.telefono}`, maxLength: 1000 }), f = el('form', { className: 'p-resp' }, t, el('button', { className: 'si', textContent: 'Enviar' }));
      f.onsubmit = e => { e.preventDefault(); if (t.value.trim()) hacer({ accion: 'responder', id: a.id, texto: t.value }, 'Enviado'); };
      return el('li', {}, el('span', { className: 'p-hora', textContent: a.canal === 'whatsapp' ? 'WhatsApp' : 'Web' }), el('div', {}, el('strong', { textContent: a.nombre || bonito(a.telefono) }), el('span', { className: 'p-sub', textContent: `${bonito(a.telefono)} · ${a.cuando}` })), el('div', { textContent: a.texto }), el('div', { className: 'acc' }, boton('Resuelto', () => hacer({ accion: 'cerrarAviso', id: a.id }, 'Cerrado. El asistente vuelve a contestarle.'))),
        a.conversacion.length ? el('div', { className: 'p-conv' }, a.conversacion.map(m => el('span', { className: m.direccion, textContent: m.texto }))) : null, a.canal === 'whatsapp' ? f : null);
    })) : el('p', { className: 'p-vacio', textContent: 'Nadie está esperando respuesta.' })],
    anuncios: () => [el('h1', { textContent: 'Contactos que llegan de los anuncios' }), d.leads.length ? el('ul', { className: 'p-lista' }, d.leads.map(l => el('li', {}, el('span', { className: 'p-hora', textContent: l.origen === 'meta-ads' ? 'Meta' : l.origen }), el('div', {}, el('strong', { textContent: l.nombre }), el('span', { className: 'p-sub', textContent: bonito(l.telefono) })), el('div', {}, l.tratamiento || 'Sin especificar', el('span', { className: 'p-sub', textContent: [l.campana, l.cuando].filter(Boolean).join(' · ') })), el('div', { className: 'acc' }, el('span', { className: `p-est ${l.estado === 'reservado' ? 'ok' : l.estado === 'revisar' ? 'mal' : ''}`, textContent: { reservado: 'Ya reservó', contactado: 'Contactado', revisar: 'Teléfono dudoso' }[l.estado] ?? l.estado }))))) : el('p', { className: 'p-vacio', textContent: 'Aún no ha entrado ningún contacto.' }),
      el('h2', { textContent: 'Lista de espera' }), d.espera.length ? el('ul', { className: 'p-lista' }, d.espera.map(e => el('li', {}, el('span', { className: 'p-hora', textContent: e.estado === 'avisada' ? 'Avisado' : 'Espera' }), el('div', {}, el('strong', { textContent: e.nombre }), el('span', { className: 'p-sub', textContent: bonito(e.telefono) })), el('div', { textContent: e.tratamiento })))) : el('p', { className: 'p-vacio', textContent: 'No hay nadie en lista de espera.' })],
    mensajes: () => [el('h1', { textContent: 'Mensajes enviados' }), d.mensajes.length ? el('ul', { className: 'p-lista' }, d.mensajes.map(m => el('li', {}, el('span', { className: 'p-hora', textContent: bonito(m.telefono) }), el('div', {}, el('strong', { textContent: TIPOS[m.tipo] ?? m.tipo }), el('span', { className: 'p-sub', textContent: m.cuando })), el('div', { className: 'p-sub', textContent: m.estado === 'fallido' ? m.error : m.texto }), el('div', { className: 'acc' }, el('span', { className: `p-est ${m.estado === 'fallido' ? 'mal' : ''}`, textContent: m.estado === 'fallido' ? 'No entregado' : 'Enviado' }))))) : el('p', { className: 'p-vacio', textContent: 'Todavía no se ha enviado nada.' })],
    ajustes() {
      const p = sel([['', 'Toda la clínica'], ...d.profesionales.map(x => [x.id, x.nombre])]), i = t => el('input', { type: t }), a = i('date'), ha = i('time'), b = i('date'), hb = i('time'), mo = el('input', { maxLength: 80, placeholder: 'Vacaciones, formación…' });
      a.required = true;
      const f = el('form', { className: 'p-form' }, campo('Quién', p), campo('Desde el día', a), campo('A las (opcional)', ha), campo('Hasta el día', b), campo('A las (opcional)', hb), campo('Motivo', mo), el('button', { className: 'si', textContent: 'Bloquear agenda' }));
      f.onsubmit = e => { e.preventDefault(); hacer({ accion: 'bloquear', profesional: p.value, fechaDesde: a.value, horaDesde: ha.value, fechaHasta: b.value, horaHasta: hb.value, motivo: mo.value }, 'Agenda bloqueada. Las citas que ya hubiera no se cancelan solas.'); };
      const t = el('input', { type: 'tel', required: true }), sal = el('pre', { hidden: true }), g = el('form', { className: 'p-form' }, campo('Móvil de la persona', t), boton('Ver sus datos', async () => { sal.hidden = false; try { sal.textContent = JSON.stringify(await api.persona(t.value), null, 2); } catch (e) { sal.textContent = e.message; } }), seguro('Borrar sus datos', () => hacer({ accion: 'borrarPersona', telefono: t.value }, 'Datos borrados y citas pendientes canceladas.')));
      g.onsubmit = e => e.preventDefault(); sal.style.cssText = 'overflow:auto;max-height:360px;font-size:14px';
      return [el('h1', { textContent: 'Bloquear agenda' }), f, el('h2', { textContent: 'Derechos de los pacientes' }), el('p', { textContent: 'Si alguien pide acceder a sus datos o que los borres, hazlo desde aquí. La historia clínica se gestiona aparte.' }), g, sal, api.salir ? el('div', {}, boton('Cerrar sesión', async () => { await api.salir(); entrar(); })) : null];
    },
  };
  const sel = o => el('select', {}, o.map(([v, t]) => el('option', { value: v, textContent: t })));
  const filaBloqueo = b => el('li', {}, el('span', { className: 'p-hora', textContent: 'Bloqueo' }), el('div', {}, el('strong', { textContent: b.profesional }), el('span', { className: 'p-sub', textContent: b.motivo })), el('div', { className: 'p-sub', textContent: `Del ${b.desde} al ${b.hasta}` }), el('div', { className: 'acc' }, seguro('Quitar', () => hacer({ accion: 'quitarBloqueo', id: b.id }, 'Agenda desbloqueada'))));
  function formCita() {
    const t = sel(d.tratamientos.map(x => [x.id, x.nombre])), f = el('input', { type: 'date', value: fecha }), h = sel([]), n = el('input', { required: true, maxLength: 60 }), m = el('input', { type: 'tel', required: true });
    const ver = async () => { try { const r = await api.huecos(t.value, f.value); h.replaceChildren(...(r.length ? r.map(x => el('option', { value: x.inicio, textContent: x.hora })) : [el('option', { value: '', textContent: 'Sin huecos' })])); } catch (e) { tosta(e.message); } };
    t.onchange = f.onchange = ver; ver();
    const form = el('form', { className: 'p-form' }, campo('Tratamiento', t), campo('Día', f), campo('Hora', h), campo('Nombre', n), campo('Móvil', m), el('button', { className: 'si', textContent: 'Guardar cita' }));
    form.onsubmit = async e => { e.preventDefault(); if (!h.value) return tosta('Elige una hora libre.'); if (await hacer({ accion: 'reservar', tratamiento: t.value, inicio: +h.value, nombre: n.value, telefono: m.value }, 'Cita guardada. Le llega la confirmación por WhatsApp.')) { nueva = false; pintar(); } };
    return form;
  }
  function pintar() {
    const pest = [['agenda', 'Agenda'], ['atencion', 'Atención', d.avisos.length], ['anuncios', 'Anuncios y espera'], ['mensajes', 'Mensajes'], ['ajustes', 'Bloqueos y datos']];
    raiz.replaceChildren(el('header', { className: 'p-cab' }, el('div', {}, el('strong', { textContent: d.clinica }), pest.map(([k, t, n]) => { const b = boton(t, () => { vista = k; pintar(); }); if (n) b.append(el('b', { textContent: n })); b.setAttribute('aria-current', vista === k); return b; }))),
      d.simulado ? el('p', { className: 'p-aviso', textContent: 'WhatsApp en modo simulado: los mensajes se registran aquí pero no se envían.' }) : '', el('main', { className: 'p-cuerpo' }, VISTAS[vista]().filter(Boolean)));
  }
  function arrancar() {
    clearInterval(reloj); cargar();
    // No se refresca mientras alguien escribe, para no borrarle el formulario.
    if (refresco) reloj = setInterval(() => { if (!document.hidden && !nueva && vista !== 'ajustes' && !raiz.querySelector('input:focus,select:focus,[data-s]') && ![...raiz.querySelectorAll('input')].some(i => i.value)) cargar(); }, refresco);
  }
  arrancar();
  return { cargar, ir(f) { fecha = f; vista = 'agenda'; return cargar(); } };
}
if (document.body?.classList.contains('panel') && !window.PACK_DEMO) montarPanel(document.body, apiPanel);
