// Asistente de la clínica. El mismo motor atiende la web y WhatsApp.
// Es un flujo guiado que entiende texto libre: no improvisa precios, consejos médicos ni huecos.
import { esFecha, fechaDe, fechaLarga, horaDe, leerFecha, minutos, sumarDias } from './tiempo.js';
import { euros, leerTelefono, limpiar, normalizar, telefonoBonito } from './texto.js';

const POR_PAGINA = 8;
const MENU = [['reservar', 'Reservar cita'], ['gestionar', 'Cambiar o cancelar'], ['precios', 'Tratamientos y precios'], ['dudas', 'Tengo una duda'], ['humano', 'Hablar con el equipo']];
const op = (id, titulo, desc) => ({ id, titulo, ...(desc && { desc }) });
const VOLVER = op('menu', 'Volver al menú');

export class Chatbot {
  constructor(servicio) { this.s = servicio; this.cfg = servicio.cfg; }

  /** @returns {{sesion: object, respuestas: {texto: string, opciones: {id,titulo,desc?}[], enlace?: {texto,url}}[]}} */
  responder(sesion, { texto = '', opcion = '', telefono = '' }) {
    const s = { ...(sesion ?? {}) };
    if (telefono) s.verificado = telefono;               // solo WhatsApp garantiza quién escribe
    const r = [], di = (t, opciones = [], enlace) => r.push({ texto: t, opciones, ...(enlace && { enlace }) });
    // Las opciones también se pueden escribir: "2" o el texto del botón.
    if (!opcion && texto && s.opciones) {
      const n = normalizar(texto), i = /^\d{1,2}$/.test(n) ? +n - 1 : -1;
      if (!['nombre', 'telefono', 'codigo'].includes(s.paso)) opcion = s.opciones[i]?.id ?? s.opciones.find(o => normalizar(o.titulo) === n)?.id ?? '';
    }
    this.di = di;
    if (opcion) this._opcion(s, String(opcion)); else this._texto(s, limpiar(texto, 500));
    this.di = null;
    s.opciones = r.at(-1)?.opciones.map(({ id, titulo }) => ({ id, titulo })) ?? [];
    return { sesion: s, respuestas: r };
  }
  saludo() { return { texto: `Hola, soy el asistente de ${this.cfg.nombre}. Puedo darte cita ahora mismo, a cualquier hora. ¿Qué necesitas?`, opciones: MENU.map(([a, b]) => op(a, b)) }; }
  _limpiarReserva(s) { for (const k of ['tratamiento', 'fecha', 'franja', 'inicio', 'mover', 'pagina', 'paso', 'tras']) delete s[k]; }
  _menu(s, t = '¿Qué más necesitas?') { this._limpiarReserva(s); this.di(t, MENU.map(([a, b]) => op(a, b))); }

  // ── Texto libre ───────────────────────────────────────────────────────────
  _texto(s, texto) {
    const n = normalizar(texto);
    if (!n) return this.di(this.saludo().texto, this.saludo().opciones);
    if (/^(menu|inicio|volver|salir|empezar)$/.test(n)) return this._menu(s);
    if (/^baja$/.test(n) && s.verificado) { this.s.baja(s.verificado); return this.di('Hecho: no te enviaremos más avisos comerciales. Seguirás recibiendo los de tus citas. Escribe ALTA si cambias de idea.'); }
    if (/^alta$/.test(n) && s.verificado) { this.s.baja(s.verificado, false); return this.di('Hecho, volveremos a avisarte.'); }
    if (/urgenc|sangr|infecc|ampolla|quemad|reaccion alergica|alergia fuerte|(mucho|fuerte|intenso) dolor|dolor (muy )?(fuerte|intenso)|no puedo respirar|me cuesta respirar|hinchaz|\bpus\b|fiebre/.test(n)) {
      this._limpiarReserva(s);
      return this.di(`Esto tiene que verlo una persona, no un asistente. Llama ahora al ${this.cfg.telefono}. Si es grave, estamos cerrados o te cuesta respirar, llama al 112.`, [op('humano', 'Dejar aviso al equipo'), VOLVER]);
    }
    if (s.paso === 'nombre') {
      if (n.length < 2 || !/[a-z]/.test(n)) return this.di('¿Me dices tu nombre y apellido?');
      s.nombre = limpiar(texto, 60);
      return this._trasNombre(s);
    }
    if (s.paso === 'telefono') {
      const tel = leerTelefono(texto);
      if (!tel) return this.di('Necesito un móvil para enviarte la confirmación y el recordatorio por WhatsApp. Por ejemplo: 612 34 56 78.');
      s.telefono = tel;
      return this._trasTelefono(s);
    }
    if (s.paso === 'codigo') {
      const c = this.s.citaPorCodigo(texto.replace(/\s/g, ''), s.telefono);
      if (!c) { s.fallos = (s.fallos ?? 0) + 1; return this.di('No encuentro ninguna cita con ese móvil y ese código. El código tiene 8 letras y números y está en el WhatsApp de confirmación.', s.fallos > 1 ? [op('humano', 'Hablar con el equipo'), VOLVER] : [VOLVER]); }
      return this._ficha(s, c);
    }
    if (s.paso === 'mensaje') { this._dejarAviso(s, texto); return; }

    const pistas = this._pistas(n);
    if (/cancel|anular|cambiar (la |mi )?(cita|hora)|mover (la |mi )?cita|no puedo ir|aplazar/.test(n)) return this._gestionar(s);
    if (/hablar con|una persona|humano|que me llam|llamadme|agente|recepcion/.test(n)) return this._humano(s);
    const eligiendo = ['dia', 'hora'].includes(s.paso);
    if (eligiendo && (pistas.fecha || pistas.franja)) { if (pistas.fecha) s.fecha = pistas.fecha; if (pistas.franja) s.franja = pistas.franja; return s.fecha ? this._horas(s) : this._dias(s); }
    if (/\b(cita|reserv\w*|hueco|disponib\w*|agendar)\b/.test(n) || (pistas.tratamiento && (pistas.fecha || /\b(quiero|querria|quisiera|me gustaria|necesito|hacerme)\b/.test(n))) || s.paso === 'tratamiento' && pistas.tratamiento) return this._reservar(s, pistas);
    const faq = this._faq(n);
    if (faq) return this._respuestaFaq(faq);
    if (/preci|cuanto (cuesta|vale|es)|tarifa|cuesta/.test(n)) return pistas.tratamiento ? this._precio(pistas.tratamiento) : this._precios();
    if (pistas.tratamiento) return this._precio(pistas.tratamiento);
    if (/^(hola|buenas|buenos dias|buenas (tardes|noches)|hey|ola)\b/.test(n)) { this._limpiarReserva(s); return this.di(this.saludo().texto, this.saludo().opciones); }
    if (/^(gracias|muchas gracias|ok|vale|perfecto|genial)\b/.test(n)) return this.di('A ti. Aquí estoy si necesitas algo más.', [VOLVER]);
    this.di('No quiero darte una respuesta equivocada. Puedo ayudarte con esto, o avisar al equipo para que te conteste una persona.', MENU.map(([a, b]) => op(a, b)));
  }
  _pistas(n) {
    let mejor = null, largo = 0;
    for (const t of this.cfg.tratamientos) for (const c of [t.nombre, ...(t.claves ?? [])].map(normalizar)) if (c.length > largo && n.includes(c)) { mejor = t.id; largo = c.length; }
    const franja = /(por|de|a) la manana|a primera hora/.test(n) ? 'manana' : /tarde/.test(n) ? 'tarde' : '';
    return { tratamiento: mejor, fecha: leerFecha(n, this.s.hoy()), franja };
  }
  _faq(n) {
    let mejor = null, puntos = 0;
    for (const p of this.cfg.preguntas) { const x = (p.claves ?? []).filter(c => n.includes(normalizar(c))).length; if (x > puntos) { mejor = p; puntos = x; } }
    return mejor;
  }

  // ── Botones ───────────────────────────────────────────────────────────────
  _opcion(s, id) {
    const [k, ...resto] = id.split(':'), v = resto.join(':');
    switch (k) {
      case 'menu': return this._menu(s);
      case 'reservar': return this._reservar(s, {});
      case 'gestionar': return this._gestionar(s);
      case 'precios': return this._precios();
      case 'dudas': return this.di('¿Sobre qué?', [...this.cfg.preguntas.slice(0, POR_PAGINA).map((p, i) => op(`faq:${i}`, p.corto ?? p.p)), op('humano', 'Otra cosa')]);
      case 'faq': return this.cfg.preguntas[v] ? this._respuestaFaq(this.cfg.preguntas[v]) : this._menu(s);
      case 'humano': return this._humano(s);
      case 'trat': if (!this.s.tratamiento(v)) return this._reservar(s, {}); s.tratamiento = v; return s.fecha ? this._horas(s) : this._dias(s);
      case 'info': return this.s.tratamiento(v) ? this._precio(v) : this._precios();
      case 'mast': return this._tratamientos(Math.max(0, Math.trunc(+v) || 0));
      case 'masd': s.pagina = esFecha(v) ? v : undefined; return this._dias(s);
      case 'dia': delete s.franja; if (!esFecha(v)) return this._dias(s); s.fecha = v; return this._horas(s);
      case 'franja': s.franja = v === 'tarde' ? 'tarde' : 'manana'; return this._horas(s);
      case 'mash': return this._horas(s, Math.max(0, Math.trunc(+v) || 0));
      case 'otrodia': delete s.fecha; delete s.franja; delete s.pagina; return this._dias(s);
      case 'hora': return this._elegirHora(s, +v);
      case 'espera': s.tras = 'espera'; return this._pedirNombre(s, 'Te apunto en la lista. En cuanto se libere un hueco te aviso por WhatsApp.');
      case 'mismo': return !s.nombre ? this._pedirNombre(s) : s.telefono ? this._trasTelefono(s) : this._trasNombre(s);
      case 'otronombre': delete s.nombre; return this._pedirNombre(s);
      case 'confirmar': return this._confirmar(s);
      case 'avisar': return this._consentir(s, v === 'si');
      case 'cita': { const c = this._propia(s, v); return c ? this._ficha(s, c) : this._gestionar(s); }
      case 'conf': { const c = this._propia(s, v); if (c && this.s.confirmarAsistencia(v)) return this.di(`Perfecto, te esperamos el ${this.s.cuando(c.inicio)}.`, [op('dudas', 'Tengo una duda')]); return this._caducada(s); }
      case 'camb': { const c = this._propia(s, v); if (!c) return this._caducada(s); this._limpiarReserva(s); s.mover = v; s.tratamiento = c.tratamiento; return this._dias(s, 'Sin problema. ¿Qué día te viene mejor?'); }
      case 'canc': { const c = this._propia(s, v); return c ? this.di(`¿Seguro que quieres cancelar tu cita del ${this.s.cuando(c.inicio)}?`, [op(`sicanc:${v}`, 'Sí, cancelar'), op(`camb:${v}`, 'Mejor cambiarla'), op('menu', 'No, la mantengo')]) : this._caducada(s); }
      case 'sicanc': { const c = this._propia(s, v); if (!c || !this.s.cancelar(v)) return this._caducada(s); return this._menu(s, 'Cita cancelada. Gracias por avisar: así podemos darle el hueco a otra persona.'); }
      case 'esp': case 'noesp': return this._ofertaEspera(s, v, k === 'esp');
      default: return this._menu(s);
    }
  }
  /** Una cita solo la toca quien demuestra que es suya: por WhatsApp (mismo número) o con código + móvil. */
  _propia(s, id) { const c = this.s.cita(id); return c && c.estado === 'confirmada' && c.inicio > this.s.ahora() && (c.telefono === s.verificado || s.autorizada === id) ? c : null; }
  _caducada(s) { this._menu(s, 'Esa cita ya no se puede modificar desde aquí.'); }

  // ── Reserva ───────────────────────────────────────────────────────────────
  _reservar(s, p) {
    this._limpiarReserva(s);
    if (p.fecha) s.fecha = p.fecha;
    if (p.franja) s.franja = p.franja;
    if (p.tratamiento) { s.tratamiento = p.tratamiento; return s.fecha ? this._horas(s) : this._dias(s); }
    s.paso = 'tratamiento';
    this._tratamientos(0);
  }
  _tratamientos(desde) {
    const t = this.cfg.tratamientos, trozo = t.slice(desde, desde + POR_PAGINA).map(x => op(`trat:${x.id}`, x.nombre, `${euros(x.precio)} · ${x.duracion} min`));
    if (t.length > desde + POR_PAGINA) trozo.push(op(`mast:${desde + POR_PAGINA}`, 'Ver más'));
    this.di('¿Qué te gustaría hacerte? Si no lo tienes claro, elige la valoración.', trozo);
  }
  _dias(s, t) {
    if (!s.tratamiento) return this._reservar(s, {});
    s.paso = 'dia';
    const desde = s.pagina && s.pagina > this.s.hoy() ? s.pagina : this.s.hoy(), d = this.s.dias(s.tratamiento, POR_PAGINA - 1, desde, s.mover);
    if (!d.length) return this.di('Ahora mismo no quedan huecos para ese tratamiento.', [op('espera', 'Avisadme si hay hueco'), op('humano', 'Hablar con el equipo'), VOLVER]);
    const o = d.map(x => op(`dia:${x.fecha}`, x.texto, x.huecos === 1 ? '1 hueco' : `${x.huecos} huecos`));
    if (d.length === POR_PAGINA - 1) o.push(op(`masd:${sumarDias(d.at(-1).fecha, 1)}`, 'Más días'));
    if (!s.mover) o.push(op('espera', 'Avisadme si hay antes'));
    this.di(t ?? `${this.s.tratamiento(s.tratamiento).nombre}. ¿Qué día te viene bien?`, o);
  }
  _horas(s, desde = 0) {
    if (!s.tratamiento) return this._reservar(s, {});
    if (!s.fecha) return this._dias(s);
    s.paso = 'hora';
    const z = this.cfg.zonaHoraria, todas = this.s.huecos(s.tratamiento, s.fecha, s.mover), esManana = h => minutos(h.hora) < 14 * 60;
    if (!todas.length) { const f = s.fecha; delete s.fecha; delete s.franja; s.pagina = f; return this._dias(s, `El ${fechaLarga(f)} no quedan huecos. Estos son los días más cercanos:`); }
    if (!s.franja && todas.length > POR_PAGINA && todas.some(esManana) && todas.some(h => !esManana(h))) return this.di(`El ${fechaLarga(s.fecha)}, ¿por la mañana o por la tarde?`, [op('franja:manana', 'Por la mañana'), op('franja:tarde', 'Por la tarde'), op('otrodia', 'Otro día')]);
    let h = s.franja ? todas.filter(x => (s.franja === 'manana') === esManana(x)) : todas, aviso = '';
    if (!h.length) { h = todas; aviso = `Por la ${s.franja === 'manana' ? 'mañana' : 'tarde'} está completo, pero tengo esto. `; delete s.franja; }
    const o = h.slice(desde, desde + POR_PAGINA).map(x => op(`hora:${x.inicio}`, horaDe(x.inicio, z)));
    if (h.length > desde + POR_PAGINA) o.push(op(`mash:${desde + POR_PAGINA}`, 'Más horas'));
    o.push(op('otrodia', 'Otro día'));
    this.di(`${aviso}Horas libres el ${fechaLarga(s.fecha)}:`, o);
  }
  _elegirHora(s, inicio) {
    if (!s.tratamiento || !Number.isSafeInteger(inicio)) return this._reservar(s, {});
    s.fecha = fechaDe(inicio, this.cfg.zonaHoraria);
    if (!this.s._hueco(s.tratamiento, inicio, s.mover)) { this.di('Ese hueco se acaba de ocupar.'); return this._horas(s); }
    s.inicio = inicio;
    if (s.mover) {
      const c = this._propia(s, s.mover);
      if (!c) return this._caducada(s);
      const n = this.s.mover(s.mover, inicio);
      return this._menu(s, `Cita cambiada: ${this.s.cuando(n.inicio)}. Te envío la nueva confirmación por WhatsApp.`);
    }
    s.tras = 'resumen';
    if (s.nombre) return this.di(`¿Reservo a nombre de ${s.nombre}?`, [op('mismo', 'Sí'), op('otronombre', 'Otro nombre')]);
    this._pedirNombre(s);
  }
  _pedirNombre(s, antes = '') { s.paso = 'nombre'; this.di(`${antes ? `${antes} ` : ''}¿A nombre de quién? Escríbeme nombre y apellido.`); }
  _trasNombre(s) {
    if (s.verificado) { s.telefono = s.verificado; return this._trasTelefono(s); }
    s.paso = 'telefono';
    this.di(`Gracias, ${s.nombre.split(' ')[0]}. ¿Cuál es tu móvil? Ahí te llegarán la confirmación y el recordatorio.`);
  }
  _trasTelefono(s) {
    if (s.tras === 'espera') {
      this.s.apuntarEspera({ tratamiento: s.tratamiento, nombre: s.nombre, telefono: s.telefono, franja: s.franja });
      return this._menu(s, 'Apuntado. Si se libera un hueco te escribo por WhatsApp y solo tendrás que pulsar un botón.');
    }
    if (s.tras === 'codigo') { s.paso = 'codigo'; return this.di('¿Y el código de la cita? Son 8 letras y números, en el WhatsApp de confirmación.'); }
    if (s.tras === 'aviso') { s.paso = 'mensaje'; return this.di('Cuéntame en una frase qué necesitas y se lo paso al equipo.'); }
    s.paso = 'resumen';
    const t = this.s.tratamiento(s.tratamiento);
    if (!t || !s.inicio) return this._reservar(s, {});
    this.di(`Lo repasamos:\n\n${t.nombre} · ${euros(t.precio)}\n${this.s.cuando(s.inicio)}\n${s.nombre} · ${telefonoBonito(s.telefono)}\n\nAl confirmar aceptas la política de privacidad. Usaremos tu móvil para avisos de esta cita.`,
      [op('confirmar', 'Confirmar cita'), op('otrodia', 'Cambiar hora'), op('menu', 'Dejarlo')], { texto: 'Política de privacidad', url: '/privacidad' });
  }
  _confirmar(s) {
    if (s.paso !== 'resumen' || !s.inicio) return this._menu(s);
    let c;
    try { c = this.s.reservar({ tratamiento: s.tratamiento, inicio: s.inicio, nombre: s.nombre, telefono: s.telefono, canal: s.verificado ? 'whatsapp' : 'chat' }); }
    catch (e) {
      if (e.codigo === 'ocupado') { this.di('Vaya, alguien acaba de reservar justo ese hueco.'); return this._horas(s); }
      if (e.codigo) return this._menu(s, e.message);
      throw e;
    }
    this._limpiarReserva(s);
    s.ultima = c.id; s.autorizada = c.id;
    const enlace = { texto: 'Ver mi cita y añadirla al calendario', url: `/cita/${c.token}` }, hecho = s.verificado ? `Cita confirmada: ${this.s.cuando(c.inicio)}, en ${this.cfg.direccion}. Te lo recordaré antes. Si te surge algo, escríbeme por aquí y la cambiamos.` : `Cita confirmada: ${this.s.cuando(c.inicio)}. Tu código es ${c.codigo}. Te lo envío también por WhatsApp.`;
    if (this.s.tratamiento(c.tratamiento).repetirDias) return this.di(`${hecho}\n\n¿Quieres que te avisemos cuando toque la siguiente sesión?`, [op('avisar:si', 'Sí, avisadme'), op('avisar:no', 'No, gracias')], enlace);
    this.di(hecho, [op('dudas', 'Tengo una duda'), VOLVER], enlace);
  }
  _consentir(s, si) {
    const c = s.ultima && this.s.cita(s.ultima);
    if (si && c && !c.marketing && c.estado === 'confirmada') {
      this.s.bd.cambiar('citas', c.id, { marketing: 1 });
      this.s.programarRevision({ ...c, marketing: 1 });
    }
    this._menu(s, si ? 'Hecho, te avisaremos. Puedes darte de baja cuando quieras respondiendo BAJA.' : 'Entendido, no te enviaremos ese aviso.');
  }

  // ── Resto ─────────────────────────────────────────────────────────────────
  _gestionar(s) {
    this._limpiarReserva(s);
    if (s.verificado) {
      const c = this.s.citasDe(s.verificado);
      if (!c.length) return this.di('No veo citas pendientes con este número.', [op('reservar', 'Reservar cita'), op('humano', 'Hablar con el equipo')]);
      if (c.length === 1) return this._ficha(s, c[0]);
      return this.di('¿Cuál de estas citas?', c.slice(0, POR_PAGINA).map(x => op(`cita:${x.id}`, `${fechaDe(x.inicio, this.cfg.zonaHoraria).split('-').reverse().slice(0, 2).join('/')} ${horaDe(x.inicio, this.cfg.zonaHoraria)}`, this.s.tratamiento(x.tratamiento)?.nombre)));
    }
    s.paso = 'telefono'; s.tras = 'codigo';
    this.di('¿Con qué móvil hiciste la reserva?', [VOLVER]);
  }
  _ficha(s, c) { this._limpiarReserva(s); s.autorizada = c.id; this.di(`${this.s.tratamiento(c.tratamiento)?.nombre}\n${this.s.cuando(c.inicio)}\n\n¿Qué hacemos?`, [op(`camb:${c.id}`, 'Cambiar día u hora'), op(`canc:${c.id}`, 'Cancelar cita'), op('menu', 'Dejarla como está')]); }
  _precios() { this.di('Estos son nuestros tratamientos. Pulsa uno para saber más.', [...this.cfg.tratamientos.slice(0, POR_PAGINA).map(t => op(`info:${t.id}`, t.nombre, `${euros(t.precio)} · ${t.duracion} min`)), op('reservar', 'Reservar cita')]); }
  _precio(id) { const t = this.s.tratamiento(id); this.di(`${t.nombre}: ${euros(t.precio)}, ${t.duracion} minutos.\n\n${t.descripcion ?? ''}`.trim(), [op(`trat:${id}`, 'Ver huecos'), op('precios', 'Otros tratamientos'), VOLVER]); }
  _respuestaFaq(p) { this.di(p.r, [op('reservar', 'Reservar cita'), op('dudas', 'Otra duda'), VOLVER]); }
  _humano(s) {
    this._limpiarReserva(s);
    s.tras = 'aviso';
    if (s.verificado) { s.paso = 'mensaje'; return this.di('Claro. Cuéntame qué necesitas y te responde una persona del equipo por aquí.'); }
    s.paso = 'nombre';
    this.di(`Puedes llamar al ${this.cfg.telefono} o dejarme un aviso y te contestan. ¿Cómo te llamas?`);
  }
  _dejarAviso(s, texto) {
    this.s.pedirAtencion({ nombre: s.nombre, telefono: s.verificado || s.telefono, texto, canal: s.verificado ? 'whatsapp' : 'web' });
    this._limpiarReserva(s);
    this.di(s.verificado ? 'Pasado al equipo. Te contestan por este mismo chat en horario de clínica. Si quieres volver al asistente, escribe MENÚ.' : 'Pasado al equipo. Te contactarán en horario de clínica.', s.verificado ? [] : [VOLVER]);
  }
  _ofertaEspera(s, id, si) {
    if (!s.verificado) return this._menu(s);
    try {
      const c = this.s.responderEspera(id, s.verificado, si);
      this._menu(s, c ? `Tuyo: ${this.s.cuando(c.inicio)}. Te envío la confirmación.` : si ? 'Esa oferta ya no está disponible.' : 'De acuerdo, te aviso con el siguiente.');
    } catch (e) { if (!e.codigo) throw e; this._menu(s, e.codigo === 'ocupado' ? 'Se te han adelantado por poco. Sigues en la lista y te aviso con el siguiente.' : e.message); }
  }
}
