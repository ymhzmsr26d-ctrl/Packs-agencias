import { euros, fechaCorta } from './util.js';

export const rutaDe = f => [f.de, f.a, f.ida, f.vuelta ?? '', f.directo ? 'd' : ''].join('|');
export const enlaceDe = f => `/?${new URLSearchParams({ v: 'vuelos', de: f.de, a: f.a, ida: f.ida, ...(f.vuelta ? { vuelta: f.vuelta } : {}), ...(f.directo ? { directo: '1' } : {}) })}`;

// Decide si hay que avisar. La referencia es el precio al guardar el favorito o el del último aviso:
// así no se repite el mismo aviso, y una segunda bajada vuelve a avisar.
export function evaluar(f, precio) {
  const cambios = { actual: precio, minimo: Math.min(precio, f.minimo ?? precio), inicial: f.inicial ?? precio, referencia: f.referencia ?? precio, bajoTope: f.tope && precio <= f.tope ? 1 : 0 };
  const porTope = !!cambios.bajoTope && !f.bajoTope, porBajada = !!f.bajada && f.referencia != null && f.referencia - precio >= f.bajada;
  if (porTope || porBajada) cambios.referencia = Math.min(precio, cambios.referencia);
  return { cambios, motivo: porTope ? 'tope' : porBajada ? 'bajada' : null };
}

export class Vigilante {
  constructor({ buscador, almacen, lugares, enviar = async () => {}, ahora = Date.now, nuevoId, registro = console }) { Object.assign(this, { buscador, almacen, lugares, enviar, ahora, nuevoId, registro }); }

  textos(f, precio, motivo) {
    const viaje = `${this.lugares.nombre(f.de)} → ${this.lugares.nombre(f.a)}`, cuando = f.vuelta ? `${fechaCorta(f.ida)} – ${fechaCorta(f.vuelta)}` : fechaCorta(f.ida);
    const antes = f.referencia != null && f.referencia > precio ? ` Antes, ${euros(f.referencia)}.` : '';
    return motivo === 'tope' ? { titulo: `${viaje}: ${euros(precio)}`, texto: `Ya está por debajo de tus ${euros(f.tope)} para el ${cuando}.${antes}` } : { titulo: `${viaje} baja ${euros(f.referencia - precio)}`, texto: `Ahora ${euros(precio)} para el ${cuando}.${antes}` };
  }

  async aplicar(f, precio) {
    const { cambios, motivo } = evaluar(f, precio), t = this.ahora();
    this.almacen.guardar('favoritos', { id: f.id, ...cambios, revisado: t });
    if (!motivo) return null;
    const aviso = { id: this.nuevoId(), usuario: f.usuario, favorito: f.id, ...this.textos(f, precio, motivo), url: enlaceDe(f), creado: t, leido: 0 };
    this.almacen.guardar('avisos', aviso);
    await this.enviar(aviso).catch(e => this.registro.error('No se pudo enviar el aviso:', e.message));
    return aviso;
  }

  // Cada trayecto se consulta una vez aunque lo sigan muchas personas.
  async revisar({ soloRuta } = {}) {
    if (this.ocupado) return this.ocupado;
    return this.ocupado = this._revisar(soloRuta).finally(() => { this.ocupado = null; });
  }
  async _revisar(soloRuta) {
    const hoy = this.buscador.hoy(), t = this.ahora(), grupos = new Map(), r = { rutas: 0, avisos: 0, fallos: 0 };
    for (const f of this.almacen.todos('favoritos', soloRuta ? { ruta: soloRuta } : {})) {
      if (f.ida < hoy) { if (!soloRuta && Date.parse(f.ida) < t - 7 * 86_400_000) this.almacen.borrar('favoritos', f.id); continue; }
      if (!grupos.has(f.ruta)) grupos.set(f.ruta, []); grupos.get(f.ruta).push(f.id);
    }
    for (const [ruta, ids] of grupos) {
      try {
        const f = this.almacen.uno('favoritos', { id: ids[0] }); if (!f) continue;
        const { vuelos } = await this.buscador.vuelos(f, { fresco: true }), precio = vuelos[0]?.precio; r.rutas++;
        if (!precio) continue;
        this.almacen.guardar('historial', { id: this.nuevoId(), ruta, momento: t, precio });
        // Se vuelve a leer cada favorito: puede haberse cambiado o borrado mientras se buscaba.
        for (const id of ids) { const x = this.almacen.uno('favoritos', { id }); if (x && await this.aplicar(x, precio)) r.avisos++; }
      } catch (e) { r.fallos++; this.registro.error(`No se pudo revisar ${ruta}: ${e.message}`); }
    }
    if (!soloRuta) { this.almacen.borrarAntes('cache', 'hasta', t); this.almacen.borrarAntes('historial', 'momento', t - 120 * 86_400_000); this.almacen.borrarAntes('avisos', 'creado', t - 60 * 86_400_000); }
    return r;
  }
}
