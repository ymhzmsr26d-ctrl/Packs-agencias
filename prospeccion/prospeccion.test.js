import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar, escribirCsv, leerCsv } from './auditar.js';
import { agrupar, dominio } from './anunciantes.js';
test('una web floja puntúa alto y una completa, bajo', () => {
  const mala = analizar('<html><title>Centro</title><body>Llámanos</body></html>', { url: 'http://a.es' });
  const buena = analizar(`<meta name="viewport" content="x"><meta name="description" content="${'x'.repeat(60)}"><script type="application/ld+json">{}</script><script src="https://widget.tidio.co/a.js"></script><a href="https://wa.me/34">w</a><a href="https://booksy.com/x">Reservar</a> Aviso legal Privacidad`, { url: 'https://b.es' });
  assert.ok(mala.necesidad >= 85, String(mala.necesidad)); assert.equal(buena.necesidad, 0); assert.deepEqual(buena.señales.reserva, ['Booksy']);
  assert.equal(analizar("<script>fbq('init','1')</script>", { url: 'https://c.es' }).anuncia, true);
});
test('detecta webs caídas, asistentes propios y WhatsApp con Joinchat', () => {
  const s = h => analizar(h, { url: 'https://a.es' }).señales;
  assert.equal(s('<h1>Congratulations, the site is created successfully!</h1>').caida, true);
  assert.deepEqual(s('<a href="#">Reservar por IA</a>').chat, ['Asistente propio']);
  assert.deepEqual(s('<div data-x="Chatbot conversation"></div><script>"chatbot"</script>').chat, []);
  assert.equal(s('<div class="joinchat"></div>').whatsapp, true);
});
test('agrupa anuncios por página sin duplicar y saca la web', () => {
  const a = { id: '1', page_id: 'p', page_name: 'Clínica X', ad_delivery_start_time: '2026-12-01', ad_creative_link_captions: ['www.clinicax.es/promo'], eu_total_reach: 10 };
  const [p] = agrupar([a, a, { ...a, id: '2', ad_creative_link_captions: ['wa.me'] }], Date.parse('2026-12-22'));
  assert.deepEqual([p.anuncios, p.dias, p.web, p.alcance], [2, 21, 'clinicax.es', 20]);
  assert.deepEqual(['fb.me', 'instagram.com', 'HTTPS://WWW.A-B.COM/x', ''].map(dominio), ['', '', 'a-b.com', '']);
});
test('CSV: ida y vuelta, y sin fórmulas ejecutables', () => {
  const [f] = leerCsv(escribirCsv(['a', 'b'], [{ a: 'di "hola", ya', b: '=HYPERLINK("x")' }]));
  assert.equal(f.a, 'di "hola", ya'); assert.ok(f.b.startsWith("'="));
});
