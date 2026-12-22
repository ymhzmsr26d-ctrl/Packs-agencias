// Envía los mensajes cuando les toca. Está todo en la base de datos: si el servidor se reinicia, no se pierde nada.
export class Planificador {
  constructor({ servicio, whatsapp, registro = console }) {
    Object.assign(this, { s: servicio, wa: whatsapp, registro, ocupado: false });
    // Un corte a mitad de envío deja el resultado en duda. Mejor avisar en el panel que escribir dos veces al paciente.
    for (const m of this.s.bd.todos('mensajes', { estado: 'enviando' })) this.s.bd.cambiar('mensajes', m.id, { estado: 'fallido', error: 'Reinicio durante el envío: comprobar a mano' });
  }
  async pasada() {
    if (this.ocupado) return;
    this.ocupado = true;
    try {
      for (const m of this.s.pendientes()) {
        const motivo = this.s.motivoDescarte(m);
        if (motivo) { this.s.bd.cambiar('mensajes', m.id, { estado: 'descartado', error: motivo }); continue; }
        this.s.bd.cambiar('mensajes', m.id, { estado: 'enviando', intentos: m.intentos + 1 });
        try {
          const idExterno = await this.wa.plantilla(m);
          this.s.bd.cambiar('mensajes', m.id, { estado: 'enviado', enviadoEn: this.s.ahora(), idExterno });
          this.s.anotar(m.telefono, 'sale', m.texto, idExterno);
        } catch (e) {
          const otra = e.reintentar && m.intentos < 4;
          this.s.bd.cambiar('mensajes', m.id, otra ? { estado: 'pendiente', error: e.message, enviarEn: this.s.ahora() + 60_000 * 2 ** m.intentos } : { estado: 'fallido', error: e.message });
          this.registro.error(`Mensaje ${m.tipo} ${otra ? 'se reintentará' : 'fallido'}: ${e.message}`);
        }
      }
    } finally { this.ocupado = false; }
  }
  arrancar() {
    const seguro = f => () => Promise.resolve().then(f).catch(e => this.registro.error(e));
    this.relojes = [setInterval(seguro(() => this.pasada()), 20_000), setInterval(seguro(() => this.s.purgar()), 6 * 3_600_000)];
    seguro(() => this.pasada())();
  }
  parar() { this.relojes?.forEach(clearInterval); }
}
