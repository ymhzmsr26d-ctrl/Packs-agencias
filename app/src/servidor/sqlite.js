import { DatabaseSync } from 'node:sqlite';
import { ESQUEMA, INDICES } from '../nucleo/almacen.js';

export class Sqlite {
  constructor(ruta) {
    this.db = new DatabaseSync(ruta);
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;');
    for (const [t, c] of Object.entries(ESQUEMA)) {
      this.db.exec(`CREATE TABLE IF NOT EXISTS ${t} (${Object.entries(c).map(([k, v]) => `${k} ${v}${k === 'id' ? ' PRIMARY KEY' : ''}`).join(', ')})`);
      const hay = new Set(this.db.prepare(`PRAGMA table_info(${t})`).all().map(x => x.name));
      for (const [k, v] of Object.entries(c)) if (!hay.has(k)) this.db.exec(`ALTER TABLE ${t} ADD COLUMN ${k} ${v}`);
    }
    for (const [t, c] of INDICES) this.db.exec(`CREATE INDEX IF NOT EXISTS i_${t}_${c.replace(/\W+/g, '_')} ON ${t}(${c})`);
    this.cache = new Map();
  }
  _p(sql) { let p = this.cache.get(sql); if (!p) { p = this.db.prepare(sql); if (this.cache.size < 300) this.cache.set(sql, p); } return p; }
  // Los nombres de columna nunca vienen del usuario, pero se comprueban igualmente contra el esquema.
  _col(t, c) { if (!ESQUEMA[t]?.[c]) throw new Error(`Columna desconocida ${t}.${c}`); return c; }
  crear(t, fila) { const k = Object.keys(fila).map(c => this._col(t, c)); this._p(`INSERT INTO ${t} (${k}) VALUES (${k.map(() => '?')})`).run(...k.map(c => fila[c])); return fila; }
  cambiar(t, id, cambios) { const k = Object.keys(cambios).map(c => this._col(t, c)); this._p(`UPDATE ${t} SET ${k.map(c => `${c}=?`)} WHERE id=?`).run(...k.map(c => cambios[c]), id); }
  borrar(t, id) { this._p(`DELETE FROM ${t} WHERE id=?`).run(id); }
  todos(t, filtro = {}, { orden, desc, limite } = {}) {
    const w = [], a = [];
    for (const [c, v] of Object.entries(filtro)) {
      this._col(t, c);
      if (v === undefined) return [];
      if (v === null || typeof v !== 'object') { w.push(`${c}=?`); a.push(v); continue; }
      if (v.en) { w.push(`${c} IN (${v.en.map(() => '?')})`); a.push(...v.en); }
      if (v.desde !== undefined) { w.push(`${c}>=?`); a.push(v.desde); }
      if (v.antes !== undefined) { w.push(`${c}<?`); a.push(v.antes); }
      if (v.no !== undefined) { w.push(`${c}<>?`); a.push(v.no); }
    }
    return this._p(`SELECT * FROM ${t}${w.length ? ` WHERE ${w.join(' AND ')}` : ''}${orden ? ` ORDER BY ${this._col(t, orden)}${desc ? ' DESC' : ''}` : ''}${limite ? ` LIMIT ${+limite}` : ''}`).all(...a);
  }
  uno(t, filtro) { return this.todos(t, filtro, { limite: 1 })[0]; }
  copia(ruta) { this._p('VACUUM INTO ?').run(ruta); }
}
