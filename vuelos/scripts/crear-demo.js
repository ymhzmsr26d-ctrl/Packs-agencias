// Junta la aplicación en un único HTML que funciona sin servidor, con precios inventados.
// Uso: node scripts/crear-demo.js [salida.html]
import { readFileSync, writeFileSync } from 'node:fs';
const lee = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), segura = t => t.replace(/<\/script/gi, '<\\/script');
const sinModulos = t => t.replace(/^import .*;$/gm, '').replace(/^export (?=const|class|function|async)/gm, '');
const nucleo = ['util', 'lugares', 'almacen', 'precios', 'demo', 'alertas', 'guias', 'itinerario', 'api'].map(f => `{{${f}}}`).join('\n').replace(/\{\{(\w+)\}\}/g, (_, f) => `// ${f}.js\n${sinModulos(lee(`src/nucleo/${f}.js`))}`);
const lugares = JSON.parse(lee('catalogo/lugares.json')).filter(l => l.w === 3);
const fuente = readFileSync(new URL('../publico/figtree.woff2', import.meta.url)).toString('base64');
const puente = `
const lugares = new Lugares(${JSON.stringify(lugares)}), nuevoId = () => crypto.randomUUID?.() ?? String(Math.random()).slice(2);
let guardado = {}; try { guardado = JSON.parse(localStorage.getItem('demo') ?? '{}'); } catch { /* sin almacenamiento */ }
const almacen = new Memoria(guardado, t => { try { localStorage.setItem('demo', JSON.stringify(t)); } catch { /* sin almacenamiento */ } });
const proveedor = new ProveedorDemo({ lugares }), buscador = new Buscador({ proveedor, almacen, lugares }), vigilante = new Vigilante({ buscador, almacen, lugares, nuevoId });
const api = crearApi({ buscador, almacen, lugares, vigilante, nuevoId, demo: proveedor });
window.API_LOCAL = (metodo, ruta, datos) => api.manejar({ metodo, ruta, consulta: metodo === 'GET' ? Object.fromEntries(Object.entries(datos ?? {}).map(([k, v]) => [k, String(v)])) : {}, cuerpo: datos ?? {}, usuario: 'demo' });`;
let html = lee('publico/index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)".*\n/g, '').replace(/<meta (property|name="description").*\n/g, '')
  .replace('<title>Bajavuelo</title>', '<title>Bajavuelo</title>\n<meta name="claude:search" content="Demostración de un buscador de vuelos en español con precios inventados. Se busca un trayecto, se ve qué día sale más barato, se guarda para recibir avisos de bajada y se genera un itinerario por días en doce ciudades. Cabecera amarilla de señalización de aeropuerto con texto negro.">')
  .replace('<link rel="stylesheet" href="/app.css">', () => `<style>${lee('publico/app.css').replace('url(/figtree.woff2)', `url(data:font/woff2;base64,${fuente})`)}</style>`)
  .replace('<script src="/app.js" type="module"></script>', () => `<script type="module">\n${segura(`{\n${nucleo}\n${puente}\n}`)}\n${segura(lee('publico/app.js'))}</script>`);
const salida = process.argv[2] ?? new URL('../demo.html', import.meta.url); writeFileSync(salida, html); console.log(`Demo creada: ${Math.round(html.length / 1024)} KB`);
