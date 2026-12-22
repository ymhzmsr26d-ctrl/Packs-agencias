// Crea la ficha de una clínica nueva a partir de la de ejemplo: npm run cliente -- clinica-perez "Clínica Pérez"
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [id, nombre] = process.argv.slice(2);
if (!/^[a-z0-9-]{3,}$/.test(id ?? '') || !nombre) { console.error('Uso: npm run cliente -- identificador "Nombre de la clínica"'); process.exit(1); }
const ruta = new URL(`../clientes/${id}.json`, import.meta.url);
if (existsSync(ruta)) { console.error(`Ya existe clientes/${id}.json`); process.exit(1); }
const c = JSON.parse(readFileSync(new URL('../clientes/demo-nacarina.json', import.meta.url)));
delete c.demo;
Object.assign(c, { id, nombre, telefono: 'PENDIENTE', whatsapp: '', email: 'PENDIENTE', direccion: 'PENDIENTE', comoLlegar: '', enlaceResena: '', cerrado: [], legal: { titular: 'PENDIENTE', nif: 'PENDIENTE', domicilio: 'PENDIENTE', registroSanitario: 'PENDIENTE', email: 'PENDIENTE' } });
c.profesionales.forEach(p => { p.nombre = 'PENDIENTE'; p.bio = ''; });
writeFileSync(ruta, `${JSON.stringify(c, null, 2)}\n`);
console.log(`Creado clientes/${id}.json. Sustituye todos los PENDIENTE: el servidor no arranca mientras quede alguno.`);
