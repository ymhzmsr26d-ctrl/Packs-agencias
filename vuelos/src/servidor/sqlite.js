import { DatabaseSync } from 'node:sqlite';
import { INDICES, TABLAS } from '../nucleo/almacen.js';

export class Sqlite {
  constructor(archivo) {
    this.db = new DatabaseSync(archivo); this.cache = new Map();
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    for (const [t, c] of Object.entries(TABLAS)) {
      this.db.exec(`CREATE TABLE IF NOT EXISTS ${t} (${Object.entries(c).map(([k, v]) => `${k} ${v}${k === 'id' ? ' PRIMARY KEY' : ''}`).join(', ')})`);
      const hay = new Set(this.db.prepare(`PRAGMA table_info(${t})`).all().map(x => x.name));
      for (const [k, v] of Object.entries(c)) if (!hay.has(k)) this.db.exec(`ALTER TABLE ${t} ADD COLUMN ${k} ${v}`);
    }
    for (const [t, c] of INDICES) this.db.exec(`CREATE INDEX IF NOT EXISTS i_${t}_${c} ON ${t}(${c})`);
  }
  p(sql) { let p = this.cache.get(sql); if (!p) this.cache.set(sql, p = this.db.prepare(sql)); return p; }
  // Los nombres de columna salen siempre del código, pero se comprueban contra el esquema antes de meterlos en el SQL.
  col(t, c) { if (!Object.hasOwn(TABLAS[t] ?? {}, c)) throw new Error(`Columna desconocida ${t}.${c}`); return c; }
  guardar(t, fila) {
    const k = Object.keys(fila).map(c => this.col(t, c)), otras = k.filter(c => c !== 'id');
    if (otras.length && this.p(`UPDATE ${t} SET ${otras.map(c => `${c}=?`).join()} WHERE id=?`).run(...otras.map(c => fila[c] ?? null), fila.id).changes) return fila;
    this.p(`INSERT INTO ${t} (${k}) VALUES (${k.map(() => '?')})`).run(...k.map(c => fila[c] ?? null)); return fila;
  }
  borrar(t, id) { this.col(t, 'id'); this.p(`DELETE FROM ${t} WHERE id=?`).run(id); }
  todos(t, filtro = {}) { this.col(t, 'id'); const k = Object.keys(filtro).map(c => this.col(t, c)); return this.p(`SELECT * FROM ${t}${k.length ? ` WHERE ${k.map(c => `${c}=?`).join(' AND ')}` : ''}`).all(...k.map(c => filtro[c])).map(x => ({ ...x })); }
  uno(t, filtro) { return this.todos(t, filtro)[0]; }
  borrarAntes(t, campo, valor) { this.p(`DELETE FROM ${t} WHERE ${this.col(t, campo)}<?`).run(valor); }
}
