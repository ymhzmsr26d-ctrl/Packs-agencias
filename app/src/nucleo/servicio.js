// Reglas del negocio: reservas, mensajes programados, lista de espera, leads y métricas.
// Todo es síncrono: con un solo proceso, comprobar y guardar un hueco es una operación indivisible.
import { DIA, HORA, aMs, fechaCorta, fechaDe, fechaLarga, horaDe, minutos, sumarDias } from './tiempo.js';
import { estaAbierto, huecosDelDia } from './disponibilidad.js';
import { PLANTILLAS, rellenar } from './plantillas.js';
import { leerTelefono, limpiar } from './texto.js';

export class ErrorReserva extends Error { constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; } }
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const aleatorio = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ABC[b % 32]).join('');
const VIVAS = { estado: 'confirmada' };

export class Servicio {
  constructor({ cfg, almacen, ahora = () => Date.now() }) { this.cfg = cfg; this.bd = almacen; this.ahora = ahora; }

  tratamiento(id) { return this.cfg.tratamientos.find(t => t.id === id); }
  profesional(id) { return this.cfg.profesionales.find(p => p.id === id); }
  hoy() { return fechaDe(this.ahora(), this.cfg.zonaHoraria); }
  cuando(ms) { const z = this.cfg.zonaHoraria; return `${fechaLarga(fechaDe(ms, z))} a las ${horaDe(ms, z)}`; }

  // ── Agenda ────────────────────────────────────────────────────────────────
  ocupado(fecha, sinCita) {
    const desde = aMs(fecha, '00:00', this.cfg.zonaHoraria) - DIA, hasta = desde + 3 * DIA;
    const citas = this.bd.todos('citas', { ...VIVAS, inicio: { desde, antes: hasta } }).filter(c => c.id !== sinCita)
      .map(c => ({ profesional: c.profesional, inicio: c.inicio, fin: c.ocupadoHasta }));
    // Un bloqueo puede durar semanas (vacaciones): se filtra por solape, no por su inicio.
    return [...citas, ...this.bd.todos('bloqueos', { inicio: { antes: hasta } }).filter(b => b.fin > desde)];
  }
  huecos(tratamientoId, fecha, sinCita) {
    const tratamiento = this.tratamiento(tratamientoId);
    if (!tratamiento) return [];
    const dia = aMs(fecha, '00:00', this.cfg.zonaHoraria), fin = aMs(sumarDias(fecha, 1), '00:00', this.cfg.zonaHoraria);
    const ocupado = this.ocupado(fecha, sinCita).filter(o => o.fin > dia && o.inicio < fin);
    return huecosDelDia(this.cfg, { tratamiento, fecha, ocupado, ahora: this.ahora() });
  }
  dias(tratamientoId, cuantos = 7, desde = this.hoy(), sinCita) {
    const r = [], tope = sumarDias(this.hoy(), this.cfg.reservas.diasVista);
    for (let f = desde; f <= tope && r.length < cuantos; f = sumarDias(f, 1)) {
      const n = this.huecos(tratamientoId, f, sinCita).length;
      if (n) r.push({ fecha: f, huecos: n, texto: fechaCorta(f) });
    }
    return r;
  }
  _hueco(tratamientoId, inicio, sinCita) {
    if (!Number.isSafeInteger(inicio)) return undefined;
    return this.huecos(tratamientoId, fechaDe(inicio, this.cfg.zonaHoraria), sinCita).find(h => h.inicio === inicio);
  }

  reservar({ tratamiento, inicio, nombre, telefono, marketing = false, canal = 'web' }) {
    const t = this.tratamiento(tratamiento);
    if (!t) throw new ErrorReserva('tratamiento', 'Ese tratamiento no existe.');
    const nom = limpiar(nombre, 60), tel = leerTelefono(telefono);
    if (nom.length < 2) throw new ErrorReserva('nombre', 'Necesitamos tu nombre.');
    if (!tel) throw new ErrorReserva('telefono', 'Necesitamos un móvil válido para enviarte la confirmación.');
    if (canal !== 'panel' && this.citasDe(tel).length >= this.cfg.reservas.maxCitasActivas) throw new ErrorReserva('limite', `Ya tienes ${this.cfg.reservas.maxCitasActivas} citas pendientes. Llámanos y lo vemos.`);
    const h = this._hueco(tratamiento, inicio);
    if (!h) throw new ErrorReserva('ocupado', 'Ese hueco se acaba de ocupar.');
    const cita = this.bd.crear('citas', {
      id: crypto.randomUUID(), codigo: aleatorio(8), token: aleatorio(26), tratamiento, profesional: h.profesional,
      inicio: h.inicio, fin: h.fin, ocupadoHasta: h.ocupadoHasta, nombre: nom, telefono: tel, precio: t.precio ?? 0, canal,
      estado: 'confirmada', asistencia: '', marketing: marketing ? 1 : 0, fueraHorario: estaAbierto(this.cfg, this.ahora()) ? 0 : 1, creada: this.ahora(),
    });
    this.programar(cita, canal !== 'whatsapp');                       // en WhatsApp ya confirma el propio asistente
    for (const l of this.bd.todos('leads', { telefono: tel, estado: { no: 'reservado' } })) this.bd.cambiar('leads', l.id, { estado: 'reservado' });
    for (const e of this.bd.todos('espera', { telefono: tel, tratamiento, estado: { no: 'cerrada' } })) this.bd.cambiar('espera', e.id, { estado: 'cerrada' });
    return cita;
  }
  cita(id) { return this.bd.uno('citas', { id }); }
  citaPorToken(token) { return token ? this.bd.uno('citas', { token }) : undefined; }
  citasDe(telefono) { return this.bd.todos('citas', { ...VIVAS, telefono, inicio: { desde: this.ahora() } }, { orden: 'inicio' }); }
  citaPorCodigo(codigo, telefono) { return this.citasDe(telefono).find(c => c.codigo === codigo.toUpperCase()); }

  cancelar(id) {
    const c = this.cita(id);
    if (!c || c.estado !== 'confirmada' || c.inicio <= this.ahora()) return false;
    this.bd.cambiar('citas', id, { estado: 'cancelada' });
    this.anularMensajes(id);
    this.ofrecerHueco(c.inicio);
    return true;
  }
  mover(id, inicio) {
    const c = this.cita(id);
    if (!c || c.estado !== 'confirmada' || c.inicio <= this.ahora()) throw new ErrorReserva('cita', 'Esa cita ya no se puede cambiar.');
    const h = this._hueco(c.tratamiento, inicio, id);
    if (!h) throw new ErrorReserva('ocupado', 'Ese hueco se acaba de ocupar.');
    const nuevo = { inicio: h.inicio, fin: h.fin, ocupadoHasta: h.ocupadoHasta, profesional: h.profesional, asistencia: '' };
    this.bd.cambiar('citas', id, nuevo);
    this.anularMensajes(id);
    this.programar({ ...c, ...nuevo }, true);
    if (h.inicio !== c.inicio) this.ofrecerHueco(c.inicio);
    return { ...c, ...nuevo };
  }
  confirmarAsistencia(id) {
    const c = this.cita(id);
    if (!c || c.estado !== 'confirmada' || c.inicio <= this.ahora()) return false;
    this.bd.cambiar('citas', id, { asistencia: 'confirmada' });
    return true;
  }
  /** "No vino": corta la petición de reseña y el aviso de próxima sesión. */
  marcarAusente(id) {
    const c = this.cita(id);
    if (!c || c.estado !== 'confirmada' || c.inicio > this.ahora()) return false;
    this.bd.cambiar('citas', id, { estado: 'ausente' });
    this.anularMensajes(id);
    return true;
  }

  // ── Mensajes programados ──────────────────────────────────────────────────
  _ventana(ms) {
    const z = this.cfg.zonaHoraria, f = fechaDe(ms, z), m = minutos(horaDe(ms, z)), { horaDesde, horaHasta } = this.cfg.mensajes;
    if (m < minutos(horaDesde)) return aMs(f, horaDesde, z);
    return m > minutos(horaHasta) ? aMs(sumarDias(f, 1), '10:00', z) : ms;
  }
  encolar(tipo, telefono, vars, { ref = '', enviarEn = this.ahora(), cargas = [] } = {}) {
    const p = PLANTILLAS[tipo];
    return this.bd.crear('mensajes', {
      id: crypto.randomUUID(), ref, tipo, telefono, texto: rellenar(p.cuerpo, vars), datos: JSON.stringify({ vars, cargas }),
      enviarEn, estado: 'pendiente', intentos: 0, error: '', enviadoEn: 0, idExterno: '',
    });
  }
  programar(c, confirmar) {
    const { cfg } = this, t = this.tratamiento(c.tratamiento), m = cfg.mensajes, ahora = this.ahora();
    const nombre = c.nombre.split(' ')[0], cuando = this.cuando(c.inicio), dir = cfg.direccion, z = cfg.zonaHoraria;
    const cargas = ['conf', 'camb', 'canc'].map(k => `${k}:${c.id}`);
    if (confirmar) this.encolar('confirmacion', c.telefono, [nombre, cfg.nombre, t.nombre, cuando, dir, c.codigo], { ref: c.id, cargas: cargas.slice(1) });
    const r1 = this._ventana(c.inicio - m.recordatorio1Horas * HORA);
    if (r1 > ahora + HORA && r1 < c.inicio - 4 * HORA) this.encolar('recordatorio1', c.telefono, [nombre, cfg.nombre, t.nombre, cuando, dir], { ref: c.id, enviarEn: r1, cargas });
    // Una cita a primera hora adelantaría el aviso a la madrugada: se envía al abrir la ventana si aún sirve.
    const r2 = Math.max(c.inicio - m.recordatorio2Horas * HORA, aMs(fechaDe(c.inicio, z), m.horaDesde, z));
    if (r2 > ahora + HORA / 2 && r2 <= c.inicio - 0.5 * HORA) this.encolar('recordatorio2', c.telefono, [nombre, horaDe(c.inicio, z), cfg.nombre, dir], { ref: c.id, enviarEn: r2 });
    if (cfg.enlaceResena) this.encolar('resena', c.telefono, [nombre, cfg.nombre], { ref: c.id, enviarEn: this._ventana(c.fin + m.resenaHoras * HORA) });
    this.programarRevision(c);
  }
  programarRevision(c) {
    const t = this.tratamiento(c.tratamiento), z = this.cfg.zonaHoraria;
    if (t.repetirDias && c.marketing) this.encolar('revision', c.telefono, [c.nombre.split(' ')[0], t.nombre, this.cfg.nombre], { ref: c.id, enviarEn: aMs(sumarDias(fechaDe(c.inicio, z), t.repetirDias), '11:00', z), cargas: ['reservar'] });
  }
  anularMensajes(ref) { for (const m of this.bd.todos('mensajes', { ref, estado: 'pendiente' })) this.bd.cambiar('mensajes', m.id, { estado: 'anulado' }); }
  pendientes() { return this.bd.todos('mensajes', { estado: 'pendiente', enviarEn: { antes: this.ahora() + 1 } }, { orden: 'enviarEn', limite: 50 }); }

  /** Última comprobación antes de enviar: el mundo pudo cambiar desde que se programó. Devuelve el motivo de descarte o ''. */
  motivoDescarte(m) {
    const ahora = this.ahora(), c = m.ref && this.cita(m.ref);
    if (!m.telefono) return 'sin teléfono';
    if (PLANTILLAS[m.tipo].categoria === 'MARKETING' && this.bd.uno('bajas', { id: m.telefono })) return 'pidió la baja';
    if (m.tipo === 'recordatorio1' && (!c || c.estado !== 'confirmada' || c.inicio - ahora < 3 * HORA)) return 'ya no aplica';
    if (m.tipo === 'recordatorio2' && (!c || c.estado !== 'confirmada' || c.inicio <= ahora)) return 'ya no aplica';
    if (m.tipo === 'confirmacion' && (!c || c.estado !== 'confirmada' || c.inicio <= ahora)) return 'ya no aplica';
    if (m.tipo === 'resena') {
      if (!c || c.estado !== 'confirmada' || ahora - c.fin > 3 * DIA) return 'ya no aplica';
      if (this.bd.uno('mensajes', { telefono: m.telefono, tipo: 'resena', estado: 'enviado', enviadoEn: { desde: ahora - this.cfg.mensajes.resenaCadaDias * DIA } })) return 'reseña ya pedida hace poco';
    }
    if (m.tipo === 'revision' && (!c || c.estado !== 'confirmada' || this.citasDe(m.telefono).length)) return 'ya tiene cita';
    if (m.tipo === 'leadSeguimiento' && this.bd.uno('leads', { id: m.ref })?.estado !== 'contactado') return 'ya respondió';
    if (m.tipo === 'espera') { const e = this.bd.uno('espera', { id: m.ref }); if (e?.estado !== 'avisada' || !this._hueco(e.tratamiento, e.ofertaInicio)) return 'hueco ya ocupado'; }
    return '';
  }

  // ── Lista de espera ───────────────────────────────────────────────────────
  apuntarEspera({ tratamiento, nombre, telefono, franja = '' }) {
    const tel = leerTelefono(telefono), nom = limpiar(nombre, 60);
    if (!tel || nom.length < 2 || !this.tratamiento(tratamiento)) throw new ErrorReserva('datos', 'Faltan datos.');
    const ya = this.bd.uno('espera', { telefono: tel, tratamiento, estado: 'activa' });
    return ya ?? this.bd.crear('espera', { id: crypto.randomUUID(), tratamiento, franja, nombre: nom, telefono: tel, estado: 'activa', ofertaInicio: 0, creada: this.ahora() });
  }
  /** Al liberarse un hueco avisa a las 3 primeras personas a las que les encaja. */
  ofrecerHueco(inicio) {
    const z = this.cfg.zonaHoraria, manana = minutos(horaDe(inicio, z)) < 14 * 60;
    this.bd.todos('espera', { estado: 'activa' }, { orden: 'creada' })
      .filter(e => (!e.franja || (e.franja === 'manana') === manana) && this._hueco(e.tratamiento, inicio)).slice(0, 3)
      .forEach(e => {
        this.bd.cambiar('espera', e.id, { estado: 'avisada', ofertaInicio: inicio });
        this.encolar('espera', e.telefono, [e.nombre.split(' ')[0], this.cfg.nombre, this.tratamiento(e.tratamiento).nombre, this.cuando(inicio)], { ref: e.id, cargas: [`esp:${e.id}`, `noesp:${e.id}`] });
      });
  }
  responderEspera(id, telefono, acepta) {
    const e = this.bd.uno('espera', { id });
    if (!e || e.telefono !== telefono || e.estado !== 'avisada') return null;
    if (!acepta) { this.bd.cambiar('espera', id, { estado: 'activa' }); return null; }
    try { return this.reservar({ tratamiento: e.tratamiento, inicio: e.ofertaInicio, nombre: e.nombre, telefono, canal: 'espera' }); }
    catch (err) { if (err.codigo === 'ocupado') this.bd.cambiar('espera', id, { estado: 'activa' }); throw err; }
  }

  // ── Leads de anuncios y atención humana ───────────────────────────────────
  entraLead({ nombre, telefono, tratamiento = '', origen = 'formulario', campana = '', marketing = false, externo = '' }) {
    if (externo && this.bd.uno('leads', { externo })) return null;
    const tel = leerTelefono(telefono), nom = limpiar(nombre, 60) || 'Hola';
    const lead = this.bd.crear('leads', { id: crypto.randomUUID(), externo, nombre: nom, telefono: tel ?? limpiar(telefono, 20), tratamiento: limpiar(tratamiento, 80), origen: limpiar(origen, 30), campana: limpiar(campana, 80), estado: tel ? 'contactado' : 'revisar', marketing: marketing ? 1 : 0, creado: this.ahora() });
    if (tel) {
      const t = this.tratamiento(lead.tratamiento), n = nom.split(' ')[0], botones = PLANTILLAS.leadNuevo.botones.map(b => b[1]);
      this.encolar('leadNuevo', tel, [n, this.cfg.nombre, (t?.nombre ?? lead.tratamiento) || 'nuestros tratamientos'], { ref: lead.id, cargas: botones });
      if (marketing) this.encolar('leadSeguimiento', tel, [n, this.cfg.nombre], { ref: lead.id, enviarEn: this._ventana(this.ahora() + this.cfg.mensajes.seguimientoLeadHoras * HORA), cargas: botones.slice(0, 2) });
    }
    return lead;
  }
  pedirAtencion({ nombre, telefono, texto, canal }) {
    return this.bd.crear('avisos', { id: crypto.randomUUID(), nombre: limpiar(nombre, 60), telefono: leerTelefono(telefono) ?? '', texto: limpiar(texto, 500), canal, estado: 'abierto', creado: this.ahora() });
  }
  atendidoPorPersona(telefono) { return !!this.bd.uno('avisos', { telefono, canal: 'whatsapp', estado: 'abierto', creado: { desde: this.ahora() - 12 * HORA } }); }
  baja(telefono, quiere = true) {
    if (!quiere) return this.bd.borrar('bajas', telefono);
    if (!this.bd.uno('bajas', { id: telefono })) this.bd.crear('bajas', { id: telefono, en: this.ahora() });
  }
  anotar(telefono, direccion, texto, idExterno = '') { this.bd.crear('conversacion', { id: crypto.randomUUID(), telefono, direccion, texto: limpiar(texto, 1000), idExterno, en: this.ahora() }); }

  // ── Panel ─────────────────────────────────────────────────────────────────
  panel(fecha = this.hoy()) {
    const z = this.cfg.zonaHoraria, de = aMs(fecha, '00:00', z), a = aMs(sumarDias(fecha, 1), '00:00', z), ahora = this.ahora();
    const mes = aMs(`${this.hoy().slice(0, 7)}-01`, '00:00', z), pasadas = this.bd.todos('citas', { inicio: { desde: ahora - 30 * DIA, antes: ahora }, estado: { en: ['confirmada', 'ausente'] } });
    const creadas = this.bd.todos('citas', { creada: { desde: mes } }), leads = this.bd.todos('leads', { creado: { desde: mes } });
    const nombreT = id => this.tratamiento(id)?.nombre ?? id;
    return {
      clinica: this.cfg.nombre, fecha, titulo: fechaLarga(fecha), esHoy: fecha === this.hoy(),
      profesionales: this.cfg.profesionales.map(p => ({ id: p.id, nombre: p.nombre })), tratamientos: this.cfg.tratamientos.map(t => ({ id: t.id, nombre: t.nombre })),
      citas: this.bd.todos('citas', { inicio: { desde: de, antes: a }, estado: { no: 'cancelada' } }, { orden: 'inicio' }).map(c => ({ id: c.id, hora: horaDe(c.inicio, z), fin: horaDe(c.fin, z), nombre: c.nombre, telefono: c.telefono, tratamiento: nombreT(c.tratamiento), profesional: this.profesional(c.profesional)?.nombre ?? '', precio: c.precio, canal: c.canal, asistencia: c.asistencia, estado: c.estado === 'confirmada' && c.fin < ahora ? 'realizada' : c.estado, empezada: c.inicio <= ahora })),
      bloqueos: this.bd.todos('bloqueos', { inicio: { antes: a } }).filter(b => b.fin > de).map(b => ({ id: b.id, motivo: b.motivo, profesional: this.profesional(b.profesional)?.nombre ?? 'Toda la clínica', desde: this.cuando(b.inicio), hasta: this.cuando(b.fin) })),
      avisos: this.bd.todos('avisos', { estado: 'abierto' }, { orden: 'creado', desc: true, limite: 50 }).map(x => ({ ...x, cuando: this.cuando(x.creado), conversacion: x.telefono && x.canal === 'whatsapp' ? this.bd.todos('conversacion', { telefono: x.telefono }, { orden: 'en', desc: true, limite: 12 }).reverse().map(m => ({ direccion: m.direccion, texto: m.texto })) : [] })),
      leads: this.bd.todos('leads', {}, { orden: 'creado', desc: true, limite: 50 }).map(l => ({ id: l.id, nombre: l.nombre, telefono: l.telefono, tratamiento: this.tratamiento(l.tratamiento)?.nombre ?? l.tratamiento, origen: l.origen, campana: l.campana, estado: l.estado, cuando: this.cuando(l.creado) })),
      espera: this.bd.todos('espera', { estado: { en: ['activa', 'avisada'] } }, { orden: 'creada', limite: 50 }).map(e => ({ id: e.id, nombre: e.nombre, telefono: e.telefono, tratamiento: nombreT(e.tratamiento), estado: e.estado })),
      mensajes: this.bd.todos('mensajes', { estado: { en: ['enviado', 'fallido'] } }, { orden: 'enviadoEn', desc: true, limite: 30 }).map(m => ({ id: m.id, tipo: m.tipo, telefono: m.telefono, texto: m.texto, estado: m.estado, error: m.error, cuando: this.cuando(m.enviadoEn || m.enviarEn) })),
      metricas: {
        reservasMes: creadas.length, fueraHorario: creadas.filter(c => c.fueraHorario && c.canal !== 'panel').length,
        ingresosPrevistos: this.bd.todos('citas', { ...VIVAS, inicio: { desde: ahora } }).reduce((s, c) => s + c.precio, 0),
        ausencias: pasadas.length ? Math.round(100 * pasadas.filter(c => c.estado === 'ausente').length / pasadas.length) : null,
        leadsMes: leads.length, leadsReservados: leads.filter(l => l.estado === 'reservado').length,
      },
    };
  }
  accion({ accion, id, ...d }) {
    switch (accion) {
      case 'cancelar': return this.cancelar(id);
      case 'ausente': return this.marcarAusente(id);
      case 'reservar': return !!this.reservar({ ...d, canal: 'panel' });
      case 'cerrarAviso': this.bd.cambiar('avisos', id, { estado: 'cerrado' }); return true;
      case 'quitarBloqueo': this.bd.borrar('bloqueos', id); return true;
      case 'bloquear': {
        const z = this.cfg.zonaHoraria, inicio = aMs(d.fechaDesde, d.horaDesde || '00:00', z), fin = d.horaHasta ? aMs(d.fechaHasta || d.fechaDesde, d.horaHasta, z) : aMs(sumarDias(d.fechaHasta || d.fechaDesde, 1), '00:00', z);
        if (!(fin > inicio)) throw new ErrorReserva('fechas', 'La fecha final debe ser posterior a la inicial.');
        if (d.profesional && !this.profesional(d.profesional)) throw new ErrorReserva('profesional', 'Ese profesional no existe.');
        this.bd.crear('bloqueos', { id: crypto.randomUUID(), profesional: d.profesional || '', inicio, fin, motivo: limpiar(d.motivo, 80) });
        return true;
      }
      case 'borrarPersona': return this.borrarPersona(d.telefono);
      default: throw new ErrorReserva('accion', 'Acción desconocida.');
    }
  }

  // ── Protección de datos ───────────────────────────────────────────────────
  exportarPersona(telefono) {
    const tel = leerTelefono(telefono);
    return tel ? Object.fromEntries(['citas', 'mensajes', 'espera', 'leads', 'avisos', 'conversacion'].map(t => [t, this.bd.todos(t, { telefono: tel })])) : null;
  }
  /** Derecho de supresión. Las citas quedan anónimas para no romper las estadísticas; la baja se conserva para respetarla. */
  borrarPersona(telefono) {
    const tel = leerTelefono(telefono);
    if (!tel) throw new ErrorReserva('telefono', 'Teléfono no válido.');
    for (const c of this.citasDe(tel)) this.cancelar(c.id);
    for (const c of this.bd.todos('citas', { telefono: tel })) { this.anularMensajes(c.id); this.bd.cambiar('citas', c.id, { nombre: 'Datos borrados', telefono: '', codigo: '', token: '' }); }
    for (const t of ['mensajes', 'espera', 'leads', 'avisos', 'conversacion']) for (const f of this.bd.todos(t, { telefono: tel })) this.bd.borrar(t, f.id);
    this.bd.borrar('sesiones', `wa:${tel}`);
    return true;
  }
  purgar() {
    const antes = this.ahora() - this.cfg.retencionMeses * 30.44 * DIA;
    for (const c of this.bd.todos('citas', { inicio: { antes }, telefono: { no: '' } })) this.bd.cambiar('citas', c.id, { nombre: 'Datos borrados', telefono: '', codigo: '', token: '' });
    for (const [t, campo] of [['mensajes', 'enviarEn'], ['leads', 'creado'], ['avisos', 'creado'], ['espera', 'creada'], ['conversacion', 'en']]) for (const f of this.bd.todos(t, { [campo]: { antes } })) this.bd.borrar(t, f.id);
    for (const s of this.bd.todos('sesiones', { actualizada: { antes: this.ahora() - 2 * DIA } })) this.bd.borrar('sesiones', s.id);
  }
}
