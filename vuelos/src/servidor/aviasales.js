import { ErrorUsuario } from '../nucleo/util.js';

// Precios de la API de datos de Aviasales (Travelpayouts). Son los más baratos que han visto sus usuarios
// en los últimos días, no una consulta en directo. Documentación: support.travelpayouts.com/hc/en-us/articles/203956163
const URL_API = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';

export class Aviasales {
  constructor({ token, marcador, pedir = fetch, porMinuto = 500, esperar = ms => new Promise(r => setTimeout(r, ms)) }) { Object.assign(this, { token, marcador, pedir, esperar }); this.paso = 60_000 / porMinuto; this.turno = 0; }

  async billetes({ de, a, ida, vuelta, directo, mercado, unico }) {
    const q = new URLSearchParams({ origin: de, departure_at: ida, currency: 'eur', sorting: 'price', direct: String(!!directo), one_way: String(!vuelta), unique: String(!!unico), limit: unico ? '200' : ida.length === 7 ? '1000' : '100', page: '1' });
    if (a) q.set('destination', a); if (vuelta) q.set('return_at', vuelta); if (mercado) q.set('market', mercado);
    // El límite oficial es de 600 por minuto y, si se pasa, bloquean hasta el minuto siguiente: se reparten.
    const t = Date.now(); this.turno = Math.max(t, this.turno + this.paso); if (this.turno > t) await this.esperar(this.turno - t);
    let r; try { r = await this.pedir(`${URL_API}?${q}`, { headers: { 'x-access-token': this.token, 'accept-encoding': 'gzip' }, signal: AbortSignal.timeout(12_000) }); } catch { throw new ErrorUsuario('La fuente de precios no responde. Prueba otra vez en un momento.', 502); }
    if (r.status === 429) throw new ErrorUsuario('Hay muchas búsquedas a la vez. Prueba en un minuto.', 503);
    if (r.status === 401 || r.status === 403) throw new Error('Aviasales rechaza TRAVELPAYOUTS_TOKEN: revísalo.');
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.success || !Array.isArray(j.data)) throw new ErrorUsuario('La fuente de precios ha fallado. Prueba otra vez en un momento.', 502);
    return j.data.filter(b => b.price > 0 && b.departure_at).map(b => ({
      precio: b.price, destino: b.destination, desde: b.origin_airport ?? b.origin, hasta: b.destination_airport ?? b.destination, sale: b.departure_at, regresa: vuelta ? b.return_at || null : null,
      escalas: b.transfers ?? 0, escalasVuelta: b.return_transfers ?? 0, durIda: b.duration_to || (vuelta ? null : b.duration) || null, durVuelta: b.duration_back || null, aerolinea: b.airline ?? '', numero: String(b.flight_number ?? ''), url: this.enlace(b.link),
    }));
  }
  enlace(l) {
    if (typeof l !== 'string' || !l.startsWith('/')) return null;
    const u = new URL(l, 'https://www.aviasales.com'); if (u.hostname !== 'www.aviasales.com') return null;
    if (this.marcador) u.searchParams.set('marker', this.marcador); return u.href;
  }
}
