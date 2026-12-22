// Las tablas de la aplicación. La versión en SQLite está en servidor/sqlite.js; esta, en memoria, sirve para las pruebas y la demo.
export const TABLAS = {
  favoritos: { id: 'TEXT', usuario: 'TEXT', ruta: 'TEXT', de: 'TEXT', a: 'TEXT', ida: 'TEXT', vuelta: 'TEXT', directo: 'INTEGER', bajada: 'REAL', tope: 'REAL', inicial: 'REAL', referencia: 'REAL', actual: 'REAL', minimo: 'REAL', bajoTope: 'INTEGER', creado: 'INTEGER', revisado: 'INTEGER' },
  avisos: { id: 'TEXT', usuario: 'TEXT', favorito: 'TEXT', titulo: 'TEXT', texto: 'TEXT', url: 'TEXT', creado: 'INTEGER', leido: 'INTEGER' },
  historial: { id: 'TEXT', ruta: 'TEXT', momento: 'INTEGER', precio: 'REAL' },
  suscripciones: { id: 'TEXT', usuario: 'TEXT', datos: 'TEXT', creado: 'INTEGER' },
  cache: { id: 'TEXT', datos: 'TEXT', hasta: 'INTEGER' },
  ajustes: { id: 'TEXT', valor: 'TEXT' },
};
export const INDICES = [['favoritos', 'usuario'], ['favoritos', 'ruta'], ['avisos', 'usuario'], ['historial', 'ruta'], ['suscripciones', 'usuario']];

export class Memoria {
  constructor(inicial = {}, alCambiar) { this.t = Object.fromEntries(Object.keys(TABLAS).map(k => [k, new Map((inicial[k] ?? []).map(f => [f.id, f]))])); this.alCambiar = alCambiar; }
  _ya() { this.alCambiar?.(Object.fromEntries(['favoritos', 'avisos', 'historial'].map(k => [k, [...this.t[k].values()]]))); }
  guardar(t, fila) { this.t[t].set(fila.id, { ...this.t[t].get(fila.id), ...fila }); this._ya(); return fila; }
  borrar(t, id) { this.t[t].delete(id); this._ya(); }
  todos(t, filtro = {}) { const f = Object.entries(filtro); return [...this.t[t].values()].filter(x => f.every(([k, v]) => x[k] === v)).map(x => ({ ...x })); }
  uno(t, filtro) { return this.todos(t, filtro)[0]; }
  borrarAntes(t, campo, valor) { for (const [k, x] of this.t[t]) if (x[campo] < valor) this.t[t].delete(k); this._ya(); }
}
