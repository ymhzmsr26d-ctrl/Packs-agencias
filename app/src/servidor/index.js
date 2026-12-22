import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { validarConfig } from '../nucleo/config.js';
import { Servicio } from '../nucleo/servicio.js';
import { Chatbot } from '../nucleo/chatbot.js';
import { Sqlite } from './sqlite.js';
import { WhatsApp } from './whatsapp.js';
import { Planificador } from './planificador.js';
import { crearServidor } from './servidor.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const env = process.env, cliente = env.CLIENTE || 'demo-nacarina', datos = env.DATOS || './datos';
if (!/^[a-z0-9-]+$/.test(cliente)) throw new Error('CLIENTE solo admite minúsculas, números y guiones');
const cfg = validarConfig(JSON.parse(readFileSync(new URL(`../../clientes/${cliente}.json`, import.meta.url))));

const whatsapp = new WhatsApp(env);
if (!cfg.demo) {
  const faltan = ['PANEL_CLAVE', 'URL_PUBLICA'].filter(k => !env[k]);
  if (!whatsapp.simulado) faltan.push(...['META_APP_SECRET', 'META_VERIFY_TOKEN'].filter(k => !env[k]));
  if (faltan.length) throw new Error(`Faltan variables: ${faltan.join(', ')}. Mira .env.ejemplo`);
  if (env.PANEL_CLAVE.length < 12) throw new Error('PANEL_CLAVE debe tener al menos 12 caracteres');
}
mkdirSync(path.join(datos, 'copias'), { recursive: true });
const almacen = new Sqlite(path.join(datos, `${cfg.id}.db`));
const servicio = new Servicio({ cfg, almacen });
const planificador = new Planificador({ servicio, whatsapp });

function copiaDiaria() {
  const dir = path.join(datos, 'copias'), f = path.join(dir, `${cfg.id}-${servicio.hoy()}.db`);
  if (!existsSync(f)) almacen.copia(f);
  readdirSync(dir).filter(x => x.startsWith(`${cfg.id}-`)).sort().slice(0, -14).forEach(x => unlinkSync(path.join(dir, x)));
}
copiaDiaria();
setInterval(() => { try { copiaDiaria(); } catch (e) { console.error('Copia de seguridad:', e.message); } }, 3_600_000);

const puerto = +(env.PORT || 3000);
const servidor = crearServidor({ servicio, chatbot: new Chatbot(servicio), whatsapp, planificador, env });
servidor.listen(puerto, () => { planificador.arrancar(); console.log(`${cfg.nombre} en http://localhost:${puerto} · WhatsApp ${whatsapp.simulado ? 'SIMULADO (no se envía nada)' : 'activo'}`); });
for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { planificador.parar(); servidor.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000); });
