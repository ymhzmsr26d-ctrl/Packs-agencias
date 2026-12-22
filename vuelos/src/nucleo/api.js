import { guiasDisponibles, planificar } from './itinerario.js';
import { rutaDe } from './alertas.js';
import { AEROLINEAS_DEMO } from './demo.js';
import { veredicto } from './precios.js';
import { ErrorUsuario } from './util.js';

const MAX_FAVORITOS = 30;
const cantidad = (v, nombre, max) => { if (v === null || v === undefined || v === '') return null; const n = Number(v); if (!Number.isFinite(n) || n < 1 || n > max) throw new ErrorUsuario(`${nombre}: escribe un importe entre 1 y ${max} €.`); return Math.round(n * 100) / 100; };

// Toda la lógica de la API, sin nada de HTTP: la usan el servidor y la demo.
export function crearApi({ buscador, almacen, lugares, vigilante, nuevoId, demo, ahora = Date.now }) {
  const mio = (t, id, usuario) => { const f = usuario && almacen.uno(t, { id: String(id) }); if (!f || f.usuario !== usuario) throw new ErrorUsuario('No existe.', 404); return f; };
  const publico = f => ({ ...f, usuario: undefined, directo: !!f.directo, deNombre: lugares.nombre(f.de), aNombre: lugares.nombre(f.a), pasado: f.ida < buscador.hoy(), historial: almacen.todos('historial', { ruta: f.ruta }).sort((a, b) => a.momento - b.momento).filter(h => h.momento >= f.creado).slice(-60).map(h => ({ m: h.momento, p: h.precio })) });
  const condiciones = c => { const r = { bajada: cantidad(c.bajada, 'Bajada', 5000), tope: cantidad(c.tope, 'Precio máximo', 20000) }; if (!r.bajada && !r.tope) throw new ErrorUsuario('Elige al menos una condición para avisarte.'); return r; };

  const rutas = {
    'GET /estado': ({ usuario }) => ({ demo: !!demo, aerolineas: demo ? AEROLINEAS_DEMO : {}, hoy: buscador.hoy(), sinLeer: usuario ? almacen.todos('avisos', { usuario, leido: 0 }).length : 0, guias: guiasDisponibles() }),
    'GET /lugares': ({ q }) => lugares.buscar(q.q ?? ''),
    'GET /vuelos': async ({ q, usuario }) => {
      const p = buscador.validar({ ...q, directo: q.directo === '1' }), [v, c] = await Promise.all([buscador.vuelos(p), buscador.calendario(p).catch(() => [])]);
      const ruta = rutaDe(p), fav = usuario ? almacen.todos('favoritos', { usuario }).find(f => f.ruta === ruta) : null;
      return { ...p, deNombre: lugares.nombre(p.de), aNombre: lugares.nombre(p.a), guia: guiasDisponibles().some(g => g.codigo === lugares.de(p.a).ciudad.c) ? lugares.de(p.a).ciudad.c : null, ...v, calendario: c, veredicto: veredicto(v.vuelos[0]?.precio, c, p.ida.slice(0, 7)), favorito: fav?.id ?? null };
    },
    'GET /explorar': async ({ q }) => ({ destinos: await buscador.explorar({ de: q.de, mes: q.mes, directo: q.directo === '1' }) }),
    'GET /itinerario': ({ q }) => planificar({ ciudad: q.ciudad, dias: q.dias, desde: q.desde || null, ritmo: q.ritmo, llegada: q.llegada, salida: q.salida, sin: (q.sin ?? '').split(',').filter(Boolean).slice(0, 40) }),

    'GET /favoritos': ({ usuario }) => usuario ? almacen.todos('favoritos', { usuario }).sort((a, b) => a.ida.localeCompare(b.ida)).map(publico) : [],
    'POST /favoritos': async ({ cuerpo, usuario }) => {
      const p = buscador.validar(cuerpo), cond = condiciones(cuerpo), ruta = rutaDe(p), suyos = almacen.todos('favoritos', { usuario });
      if (suyos.some(f => f.ruta === ruta)) throw new ErrorUsuario('Ya sigues este viaje.', 409);
      if (suyos.length >= MAX_FAVORITOS) throw new ErrorUsuario(`Puedes seguir hasta ${MAX_FAVORITOS} viajes.`, 409);
      const precio = (await buscador.vuelos(p)).vuelos[0]?.precio ?? null, t = ahora();
      if (almacen.todos('favoritos', { usuario }).some(f => f.ruta === ruta)) throw new ErrorUsuario('Ya sigues este viaje.', 409);
      const f = { id: nuevoId(), usuario, ruta, ...p, directo: p.directo ? 1 : 0, ...cond, inicial: precio, referencia: precio, actual: precio, minimo: precio, bajoTope: precio && cond.tope && precio <= cond.tope ? 1 : 0, creado: t, revisado: precio ? t : null };
      almacen.guardar('favoritos', f); if (precio) almacen.guardar('historial', { id: nuevoId(), ruta, momento: t, precio });
      return publico(f);
    },
    'PATCH /favoritos/:id': ({ id, cuerpo, usuario }) => {
      const f = mio('favoritos', id, usuario), cond = condiciones(cuerpo);
      almacen.guardar('favoritos', { id, ...cond, bajoTope: f.actual && cond.tope && f.actual <= cond.tope ? 1 : 0 });
      return publico(almacen.uno('favoritos', { id }));
    },
    'DELETE /favoritos/:id': ({ id, usuario }) => { mio('favoritos', id, usuario); almacen.borrar('favoritos', id); return {}; },

    'GET /avisos': ({ usuario }) => usuario ? almacen.todos('avisos', { usuario }).sort((a, b) => b.creado - a.creado).slice(0, 50).map(a => ({ ...a, usuario: undefined })) : [],
    'POST /avisos/leidos': ({ usuario }) => { for (const a of almacen.todos('avisos', { usuario, leido: 0 })) almacen.guardar('avisos', { id: a.id, leido: 1 }); return {}; },
    'DELETE /datos': ({ usuario }) => { if (usuario) for (const t of ['favoritos', 'avisos', 'suscripciones']) for (const x of almacen.todos(t, { usuario })) almacen.borrar(t, x.id); return {}; },
  };
  // Solo en modo demo: permite ver un aviso sin esperar a que baje un precio de verdad.
  if (demo) rutas['POST /demo/bajar/:id'] = async ({ id, usuario }) => { const f = mio('favoritos', id, usuario); demo.rebajar(f.de, f.a); await vigilante.revisar({ soloRuta: f.ruta }); return publico(almacen.uno('favoritos', { id })); };

  const NECESITA_USUARIO = /^(POST|PATCH)/;
  return {
    creaUsuario: metodo => NECESITA_USUARIO.test(metodo),
    async manejar({ metodo, ruta, consulta = {}, cuerpo = {}, usuario = null }) {
      let f = rutas[`${metodo} ${ruta}`], id;
      if (!f) { const i = ruta.lastIndexOf('/'); id = ruta.slice(i + 1); f = rutas[`${metodo} ${ruta.slice(0, i)}/:id`]; }
      if (!f) throw new ErrorUsuario('No existe.', 404);
      if (NECESITA_USUARIO.test(metodo) && !usuario) throw new ErrorUsuario('Falta la sesión.', 401);
      return f({ q: consulta, cuerpo, usuario, id });
    },
  };
}
