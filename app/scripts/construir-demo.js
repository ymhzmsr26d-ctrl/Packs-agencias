// Genera comercial/demo.html: un único archivo con la web, el móvil y el panel funcionando sin servidor.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { variables } from '../src/web/paginas.js';
const R = fileURLToPath(new URL('..', import.meta.url)), lee = f => readFileSync(path.join(R, f), 'utf8'), b64 = (f, t) => `data:${t};base64,${readFileSync(path.join(R, f)).toString('base64')}`;
const ficha = JSON.parse(lee(`clientes/${process.argv[2] || 'demo-nacarina'}.json`));

// Empaquetador mínimo: cada módulo en su propia función, en orden de dependencias.
const hechos = new Map(), exportado = new Map(), salida = [];
function modulo(f) {
  if (hechos.has(f)) return;
  hechos.set(f, `m${hechos.size}`);
  let c = lee(f); const exporta = [];
  c = c.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?$/gm, (_, n, d) => { const g = path.join(path.dirname(f), d); modulo(g); for (const x of n.split(',').map(y => y.trim()).filter(Boolean)) if (!exportado.get(g).includes(x)) throw new Error(`${f}: ${d} no exporta ${x}`); return `const {${n}} = ${hechos.get(g)};`; });
  c = c.replace(/^export (async function|function|class|const|let) ([\w$]+)/gm, (_, k, n) => { exporta.push(n); return `${k} ${n}`; });
  if (/^(import|export) /m.test(c)) throw new Error(`Sintaxis de módulo no contemplada en ${f}`);
  exportado.set(f, exporta);
  salida.push(`// ${f}\nconst ${hechos.get(f)} = (() => {\n${c}\nreturn { ${exporta.join(', ')} };\n})();`);
}
modulo('src/demo/demo.js');
const js = salida.join('\n').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const imagenes = Object.fromEntries(Object.entries(ficha.imagenes ?? {}).filter(([k]) => !k.endsWith('Alt')).map(([, f]) => [f, b64(`publico/img/${f}`, f.endsWith('.png') ? 'image/png' : f.endsWith('.webp') ? 'image/webp' : 'image/jpeg')]));
const fuentes = `@font-face{font-family:Marcellus;src:url(${b64('publico/fuentes/marcellus.woff2', 'font/woff2')}) format("woff2")}@font-face{font-family:Figtree;src:url(${b64('publico/fuentes/figtree.woff2', 'font/woff2')}) format("woff2");font-weight:300 900}`;
const paso = (p, t, d) => `<li data-p="${p}"><div><strong>${t}</strong><small>${d}</small></div></li>`;
const rango = (id, t, n, min, max, paso, v) => `<label><span>${t}<output id="o-${id}"></output></span><input type="range" id="c-${id}" name="${n}" min="${min}" max="${max}" step="${paso}" value="${v}"></label>`;
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demo pack clínicas</title>
<meta name="claude:search" content="Demo interactiva de un sistema de citas para clínicas: web con reserva online, asistente por chat y WhatsApp, recordatorios, petición de reseña y panel de recepción. Se reserva una cita y se adelanta el reloj para ver cada mensaje en un móvil simulado. Incluye calculadora de citas recuperadas. Tonos ciruela y rosa.">
<meta name="robots" content="noindex"><style>${fuentes}
${variables(ficha.tema)}
body{margin:0;background:#fff;color:#2b0d1e}
${['publico/web.css', 'publico/panel.css', 'src/demo/demo.css'].map(lee).join('\n')}</style></head><body>
<nav class="d-barra" aria-label="Vistas de la demo"><div role="tablist"><button type="button" role="tab" data-v="movil" aria-selected="true">Móvil del paciente</button><button type="button" role="tab" data-v="web" aria-selected="false">Web</button><button type="button" role="tab" data-v="panel" aria-selected="false">Panel de recepción</button><button type="button" role="tab" data-v="numeros" aria-selected="false">Cuánto se recupera</button></div></nav>
<main class="demo d-vista" id="v-movil"><div class="d-sim">
<div class="d-guia"><h1>Una cita de principio a fin, sin tocar el teléfono</h1><p>Escribe en el móvil como si fueras paciente, o deja que la demo avance sola. La cita aparece también en la web y en el panel.</p>
<div class="d-botones"><button class="d-b d-si" id="d-avanzar" type="button">Reservar por mí</button><button class="d-b" id="d-otra" type="button">Empezar de cero</button></div>
<ol class="d-pasos">${paso('reserva', 'Pide cita', 'Escribiendo o pulsando, a cualquier hora.')}${paso('confirmacion', 'Confirmación al instante', 'Con dirección, código y botones para cambiarla.')}${paso('recordatorio1', 'Recordatorio el día antes', 'Pide confirmar. Si no puede ir, el hueco se libera.')}${paso('recordatorio2', 'Aviso 2 horas antes', 'Con la hora y la dirección.')}${paso('resena', 'Reseña 2 horas después', 'Un botón lleva directo a Google.')}</ol>
<div class="d-otras"><h2>Otras situaciones</h2><div class="d-botones"><button class="d-b" id="d-lead" type="button">Rellena un anuncio de Instagram</button><button class="d-b" id="d-espera" type="button">Alguien cancela y estaba en lista de espera</button></div><p><small>Clínica, personas y precios ficticios. No se envía ningún mensaje real.</small></p></div></div>
<div class="d-movil"><div class="d-pant"><header><div class="d-hora"><span id="d-reloj"></span><span id="d-fecha"></span></div><strong>${ficha.nombre} en WhatsApp</strong></header><div class="chat-hilo" id="d-hilo" role="log" aria-live="polite"></div><form id="d-form"><input id="d-texto" placeholder="Escribe un mensaje" aria-label="Mensaje" autocomplete="off"><button type="submit">Enviar</button></form></div></div>
</div></main>
<div class="web d-vista" id="v-web" hidden></div>
<div class="panel d-vista" id="v-panel" hidden></div>
<main class="demo d-vista" id="v-numeros" hidden><div class="d-num"><div><h1>Lo que se queda en cada silla vacía</h1><form id="d-calc">
${rango('citas', 'Citas al mes', 'citas', 40, 1000, 10, 200)}${rango('precio', 'Precio medio de la cita', 'precio', 20, 400, 5, 70)}${rango('aus', 'Pacientes que no vienen', 'aus', 1, 35, 1, 12)}${rango('red', 'Ausencias que se evitan', 'red', 5, 60, 5, 25)}${rango('cuota', 'Cuota mensual del pack', 'cuota', 0, 600, 1, 197)}</form></div>
<div class="d-res"><p>Resultado al mes</p><strong id="r-total"></strong><dl id="r-lista"></dl><p><small>Es una estimación con los valores que pones a la izquierda, no una promesa. No cuenta las reservas nuevas fuera de horario ni las reseñas.</small></p></div></div></main>
<script>window.PACK_DEMO=${JSON.stringify({ ficha, imagenes }).replace(/</g, '\\u003c')}</script>
<script>{\n${js}\n}</script></body></html>`;
const destino = path.join(R, '..', 'comercial', 'demo.html');
writeFileSync(destino, html);
console.log(`${path.normalize(destino)} · ${Math.round(html.length / 1024)} KB`);
