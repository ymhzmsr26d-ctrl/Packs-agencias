import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Vigilante } from '../nucleo/alertas.js';
import { crearApi } from '../nucleo/api.js';
import { ProveedorDemo } from '../nucleo/demo.js';
import { Lugares } from '../nucleo/lugares.js';
import { Buscador } from '../nucleo/precios.js';
import { Aviasales } from './aviasales.js';
import { Push, crearClaves } from './push.js';
import { crearServidor } from './servidor.js';
import { Sqlite } from './sqlite.js';

const { env } = process, carpeta = env.DATOS || 'datos', url = (env.URL_PUBLICA || '').replace(/\/$/, '');
mkdirSync(carpeta, { recursive: true });
const almacen = new Sqlite(path.join(carpeta, env.TRAVELPAYOUTS_TOKEN ? 'vuelos.db' : 'demo.db')); // los precios de ejemplo nunca se mezclan con los reales
const lugares = new Lugares(JSON.parse(readFileSync(new URL('../../catalogo/lugares.json', import.meta.url), 'utf8')));
const proveedor = env.TRAVELPAYOUTS_TOKEN ? new Aviasales({ token: env.TRAVELPAYOUTS_TOKEN, marcador: env.TRAVELPAYOUTS_MARCADOR }) : new ProveedorDemo({ lugares });

let claves = almacen.uno('ajustes', { id: 'vapid' })?.valor; if (!claves) almacen.guardar('ajustes', { id: 'vapid', valor: claves = JSON.stringify(crearClaves()) });
const push = new Push({ almacen, claves: JSON.parse(claves), contacto: env.CONTACTO ? `mailto:${env.CONTACTO}` : url || 'https://localhost' });
const buscador = new Buscador({ proveedor, almacen, lugares });
const vigilante = new Vigilante({ buscador, almacen, lugares, nuevoId: randomUUID, enviar: a => push.enviar(a) });
const api = crearApi({ buscador, almacen, lugares, vigilante, nuevoId: randomUUID, demo: proveedor.demo ? proveedor : null });
const servidor = crearServidor({ api, almacen, push, seguro: url.startsWith('https:'), detrasDeProxy: env.DETRAS_DE_PROXY === '1' });

const cada = Math.max(15, Number(env.REVISAR_CADA_MIN) || 60) * 60_000;
const revisar = () => vigilante.revisar().then(r => r.rutas && console.log(`Revisados ${r.rutas} viajes: ${r.avisos} avisos, ${r.fallos} fallos`)).catch(e => console.error('Fallo al revisar:', e));
setTimeout(revisar, 30_000); setInterval(revisar, cada);

servidor.listen(Number(env.PORT) || 3000, () => console.log(`http://localhost:${servidor.address().port}${proveedor.demo ? '  (precios de ejemplo: falta TRAVELPAYOUTS_TOKEN)' : ''}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { servidor.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
