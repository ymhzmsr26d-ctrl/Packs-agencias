// Envía a revisión de Meta las plantillas de WhatsApp de una clínica: npm run plantillas [-- --ver]
import { existsSync, readFileSync } from 'node:fs';
import { PLANTILLAS } from '../src/nucleo/plantillas.js';
if (existsSync('.env')) process.loadEnvFile('.env');
const e = process.env, cfg = JSON.parse(readFileSync(new URL(`../clientes/${e.CLIENTE || 'demo-nacarina'}.json`, import.meta.url)));
const listas = Object.values(PLANTILLAS).filter(p => !p.enlace || cfg.enlaceResena).map(p => ({
  name: p.nombre, language: e.WHATSAPP_IDIOMA || 'es_ES', category: p.categoria,
  components: [{ type: 'BODY', text: p.cuerpo, example: { body_text: [p.ejemplo] } },
    ...(p.botones.length || p.enlace ? [{ type: 'BUTTONS', buttons: p.enlace ? [{ type: 'URL', text: p.enlace, url: cfg.enlaceResena }] : p.botones.map(([text]) => ({ type: 'QUICK_REPLY', text })) }] : [])],
}));
if (process.argv.includes('--ver')) { console.log(JSON.stringify(listas, null, 2)); process.exit(0); }
if (!e.WHATSAPP_TOKEN || !e.WHATSAPP_WABA_ID) { console.error('Faltan WHATSAPP_TOKEN y WHATSAPP_WABA_ID en .env. Para ver las plantillas sin enviarlas: npm run plantillas -- --ver'); process.exit(1); }
if (cfg.enlaceResena?.includes('TU_PLACE_ID')) { console.error('Pon el enlace de reseñas real de la clínica en su ficha antes de continuar.'); process.exit(1); }
let mal = 0;
for (const p of listas) {
  const r = await fetch(`${e.GRAPH_URL || 'https://graph.facebook.com'}/${e.GRAPH_VERSION || 'v26.0'}/${e.WHATSAPP_WABA_ID}/message_templates`, { method: 'POST', headers: { authorization: `Bearer ${e.WHATSAPP_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(p) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) mal++;
  console.log(`${r.ok ? 'OK   ' : 'ERROR'} ${p.name}: ${r.ok ? `${j.status}, categoría ${j.category}` : j.error?.error_user_msg ?? j.error?.message ?? r.status}`);
}
process.exit(mal ? 1 : 0);
