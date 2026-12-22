// Esquema común y almacén en memoria (pruebas y demo). El del servidor está en servidor/sqlite.js.
const T = 'TEXT', N = 'INTEGER';
export const ESQUEMA = {
  citas: { id: T, codigo: T, token: T, tratamiento: T, profesional: T, inicio: N, fin: N, ocupadoHasta: N, nombre: T, telefono: T, precio: N, canal: T, estado: T, asistencia: T, marketing: N, fueraHorario: N, creada: N },
  bloqueos: { id: T, profesional: T, inicio: N, fin: N, motivo: T },
  mensajes: { id: T, ref: T, tipo: T, telefono: T, texto: T, datos: T, enviarEn: N, estado: T, intentos: N, error: T, enviadoEn: N, idExterno: T },
  espera: { id: T, tratamiento: T, franja: T, nombre: T, telefono: T, estado: T, ofertaInicio: N, creada: N },
  leads: { id: T, externo: T, nombre: T, telefono: T, tratamiento: T, origen: T, campana: T, estado: T, marketing: N, creado: N },
  avisos: { id: T, nombre: T, telefono: T, texto: T, canal: T, estado: T, creado: N },
  conversacion: { id: T, telefono: T, direccion: T, texto: T, idExterno: T, en: N },
  sesiones: { id: T, datos: T, actualizada: N },
  bajas: { id: T, en: N },
};
export const INDICES = [['citas', 'inicio'], ['citas', 'telefono'], ['citas', 'token'], ['mensajes', 'estado, enviarEn'], ['mensajes', 'ref'], ['conversacion', 'telefono'], ['conversacion', 'idExterno'], ['leads', 'telefono']];

const cumple = (fila, filtro) => Object.entries(filtro).every(([c, v]) => {
  if (v === null || typeof v !== 'object') return fila[c] === v;
  if (v.en) return v.en.includes(fila[c]);
  return (v.desde === undefined || fila[c] >= v.desde) && (v.antes === undefined || fila[c] < v.antes) && (v.no === undefined || fila[c] !== v.no);
});

export class Memoria {
  constructor() { this.t = Object.fromEntries(Object.keys(ESQUEMA).map(k => [k, []])); }
  crear(tabla, fila) { this.t[tabla].push({ ...fila }); return fila; }
  cambiar(tabla, id, cambios) { const f = this.t[tabla].find(x => x.id === id); if (f) Object.assign(f, cambios); }
  borrar(tabla, id) { this.t[tabla] = this.t[tabla].filter(x => x.id !== id); }
  todos(tabla, filtro = {}, { orden, desc, limite } = {}) {
    let r = this.t[tabla].filter(f => cumple(f, filtro)).map(f => ({ ...f }));
    if (orden) r.sort((a, b) => (a[orden] < b[orden] ? -1 : a[orden] > b[orden] ? 1 : 0) * (desc ? -1 : 1));
    return limite ? r.slice(0, limite) : r;
  }
  uno(tabla, filtro) { return this.todos(tabla, filtro, { limite: 1 })[0]; }
}
