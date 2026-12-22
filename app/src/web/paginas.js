// Páginas públicas. Funciones puras: ficha de la clínica -> HTML.
import { esc, euros } from '../nucleo/texto.js';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const color = (c, d) => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : d;
export const variables = t => `:root{--principal:${color(t?.principal, '#4b1232')};--suave:${color(t?.suave, '#f6e3df')};--acento:${color(t?.acento, '#f0502e')};--tinta:${color(t?.tinta, '#2b0d1e')}}`;
const wa = cfg => cfg.whatsapp ? `https://wa.me/${esc(cfg.whatsapp)}` : '';
const tel = cfg => `tel:${esc(cfg.telefono.replace(/[^\d+]/g, ''))}`;

function horarioAgrupado(h) {
  const filas = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const texto = (h[d] ?? []).map(t => t.replace('-', ' a ')).join(' y ') || 'Cerrado', u = filas.at(-1);
    if (u?.texto === texto) u.a = d; else filas.push({ de: d, a: d, texto });
  }
  return filas.map(f => [f.de === f.a ? DIAS[f.de] : `${DIAS[f.de]} a ${DIAS[f.a].toLowerCase()}`, f.texto]);
}

function datosEstructurados(cfg, url) {
  const NOMBRES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return JSON.stringify([{
    '@context': 'https://schema.org', '@type': cfg.tipo ?? 'LocalBusiness', name: cfg.nombre, url: url || undefined, telephone: cfg.telefono, email: cfg.email,
    address: { '@type': 'PostalAddress', streetAddress: cfg.direccion, addressLocality: cfg.ciudad, addressCountry: 'ES' },
    openingHoursSpecification: Object.entries(cfg.horario).flatMap(([d, t]) => t.map(x => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: NOMBRES[d], opens: x.slice(0, 5), closes: x.slice(6) }))),
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Tratamientos', itemListElement: cfg.tratamientos.map(t => ({ '@type': 'Offer', price: t.precio, priceCurrency: 'EUR', itemOffered: { '@type': 'Service', name: t.nombre, description: t.descripcion } })) },
  }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: cfg.preguntas.map(p => ({ '@type': 'Question', name: p.p, acceptedAnswer: { '@type': 'Answer', text: p.r } })) }]).replace(/</g, '\\u003c');
}

export function cuerpoWeb(cfg, { imagen = n => `/publico/img/${n}`, legal = p => `/${p}` } = {}) {
  const i = cfg.imagenes ?? {}, grupos = Map.groupBy(cfg.tratamientos, t => t.grupo ?? 'Tratamientos');
  const foto = (n, alt, extra = '') => n ? `<img src="${esc(imagen(n))}" alt="${esc(alt)}" ${extra}>` : '';
  return `
<a class="saltar" href="#contenido">Ir al contenido</a>
<header class="cab"><div class="ancho">
  <a class="marca" href="#contenido">${esc(cfg.nombre)}</a>
  <nav aria-label="Principal"><a href="#tratamientos">Tratamientos</a><a href="#equipo">Equipo</a><a href="#centro">El centro</a><a href="#preguntas">Preguntas</a></nav>
  <a class="boton" href="#reservar">Reservar cita</a>
</div></header>
<main id="contenido">
<section class="portada">
  <div class="portada-texto">
    <h1>${esc(cfg.titular)}</h1>
    <p>${esc(cfg.entradilla)}</p>
    <div class="acciones"><a class="boton grande" href="#reservar">Elegir día y hora</a><button class="enlace" type="button" data-abrir-chat>Preguntar al asistente</button></div>
    <div class="proximos" data-proximos hidden><strong>Próximos huecos para ${esc(cfg.tratamientos[0].nombre.toLowerCase())}</strong><div></div></div>
  </div>
  <div class="portada-foto">${foto(i.portada, i.portadaAlt, 'fetchpriority="high"')}</div>
</section>

<section class="carta ancho" id="tratamientos">
  <div class="carta-cab"><h2>Tratamientos y precios</h2><p>El precio que ves es el que pagas. Los tratamientos médicos empiezan siempre con una valoración.</p>${foto(i.detalle, i.detalleAlt, 'loading="lazy"')}</div>
  <div class="carta-lista">${[...grupos].map(([g, ts]) => `
    <h3>${esc(g)}</h3>
    <ul>${ts.map(t => `<li><div><h4>${esc(t.nombre)}</h4><p>${esc(t.descripcion)}</p></div><span class="precio">${esc(euros(t.precio))}<small>${t.duracion} min</small></span><button type="button" class="pedir" data-tratamiento="${esc(t.id)}" aria-label="Reservar ${esc(t.nombre)}">Reservar</button></li>`).join('')}</ul>`).join('')}
  </div>
</section>

<section class="pasos"><div class="ancho">
  <h2>Así es venir por primera vez</h2>
  <ol><li><h3>Eliges hora</h3><p>Desde aquí o por WhatsApp, también de noche y en festivo. Te llega la confirmación al momento.</p></li>
  <li><h3>Te lo recordamos</h3><p>El día antes y dos horas antes. Si no puedes venir, cambias la cita con un botón.</p></li>
  <li><h3>Te valoramos</h3><p>Miramos tu caso y te decimos qué conviene, qué no y cuánto cuesta. Tú decides con calma.</p></li></ol>
</div></section>

<section class="equipo ancho" id="equipo">
  <h2>Quién te atiende</h2>
  <ul>${cfg.profesionales.map(p => `<li>${p.foto ? foto(p.foto, p.nombre, 'loading="lazy"') : ''}<h3>${esc(p.nombre)}</h3><p class="cargo">${esc(p.cargo)}${p.colegiado ? ` · Colegiado/a ${esc(p.colegiado)}` : ''}</p><p>${esc(p.bio)}</p></li>`).join('')}</ul>
</section>

<section class="centro" id="centro">
  ${foto(i.centro, i.centroAlt, 'loading="lazy"')}
  <div class="centro-datos">
    <h2>Dónde estamos</h2>
    <p>${esc(cfg.direccion)}<br>${esc(cfg.comoLlegar)}</p>
    <dl>${horarioAgrupado(cfg.horario).map(([d, h]) => `<div><dt>${d}</dt><dd>${h}</dd></div>`).join('')}</dl>
    <p class="contacto"><a href="${tel(cfg)}">${esc(cfg.telefono)}</a>${cfg.mapa ? `<a href="${esc(cfg.mapa)}" rel="noopener" target="_blank">Cómo llegar</a>` : ''}${cfg.enlacePerfilGoogle ? `<a href="${esc(cfg.enlacePerfilGoogle)}" rel="noopener" target="_blank">Leer reseñas en Google</a>` : ''}</p>
  </div>
</section>

<section class="reserva" id="reservar"><div class="ancho">
  <div><h2>Reserva tu cita</h2><p>Sin pagos por adelantado. Puedes cambiarla o cancelarla cuando quieras.</p></div>
  <form data-reserva novalidate>
    <label for="r-trat">Tratamiento</label>
    <select id="r-trat" name="tratamiento">${[...grupos].map(([g, ts]) => `<optgroup label="${esc(g)}">${ts.map(t => `<option value="${esc(t.id)}">${esc(t.nombre)} · ${esc(euros(t.precio))}</option>`).join('')}</optgroup>`).join('')}</select>
    <fieldset><legend>Día</legend><div class="fichas" data-dias></div></fieldset>
    <fieldset><legend>Hora</legend><div class="fichas" data-horas></div></fieldset>
    <div class="dos"><div><label for="r-nombre">Nombre y apellido</label><input id="r-nombre" name="nombre" autocomplete="name" maxlength="60" required></div>
    <div><label for="r-tel">Móvil</label><input id="r-tel" name="telefono" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" required></div></div>
    <label class="marca-casilla"><input type="checkbox" id="r-priv" name="privacidad"><span>He leído y acepto la <a href="${legal('privacidad')}" target="_blank">política de privacidad</a>.</span></label>
    <label class="marca-casilla"><input type="checkbox" id="r-mark" name="marketing"><span>Avisadme por WhatsApp cuando toque la próxima sesión (opcional).</span></label>
    <p class="fallo" role="alert" data-fallo hidden></p>
    <button class="boton grande" type="submit">Confirmar cita</button>
  </form>
</div></section>

<section class="preguntas ancho" id="preguntas">
  <h2>Preguntas frecuentes</h2>
  <div>${cfg.preguntas.map(p => `<details><summary>${esc(p.p)}</summary><p>${esc(p.r)}</p></details>`).join('')}</div>
</section>
</main>
<footer class="pie"><div class="ancho">
  <div><p class="marca">${esc(cfg.nombre)}</p><p>${esc(cfg.direccion)}<br><a href="${tel(cfg)}">${esc(cfg.telefono)}</a><br><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></p></div>
  <p>${cfg.legal.registroSanitario ? `Centro sanitario autorizado. Registro n.º ${esc(cfg.legal.registroSanitario)}.<br>` : ''}${esc(cfg.legal.titular)} · NIF ${esc(cfg.legal.nif)}</p>
  <p class="legales"><a href="${legal('aviso-legal')}">Aviso legal</a><a href="${legal('privacidad')}">Privacidad</a><a href="${legal('cookies')}">Cookies</a></p>
</div>${cfg.demo ? '<p class="ancho aviso-demo">Web de demostración: la clínica, el equipo, los precios y las imágenes son ficticios.</p>' : ''}</footer>`;
}

const cabeza = (cfg, titulo, extra = '') => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title>${cfg.demo ? '<meta name="robots" content="noindex">' : ''}
<link rel="preload" href="/publico/fuentes/marcellus.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/publico/fuentes.css"><link rel="stylesheet" href="/publico/web.css"><style>${variables(cfg.tema)}</style><meta name="theme-color" content="${color(cfg.tema?.principal, '#4b1232')}">${extra}</head>`;

export function paginaWeb(cfg, { url = '' } = {}) {
  const titulo = cfg.tituloSeo ?? `${cfg.nombre} · ${cfg.ciudad}`;
  return `${cabeza(cfg, titulo, `<meta name="description" content="${esc(cfg.descripcionSeo)}"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(cfg.descripcionSeo)}"><meta property="og:type" content="website"><meta property="og:locale" content="es_ES">${url ? `<link rel="canonical" href="${esc(url)}/"><meta property="og:url" content="${esc(url)}/">${cfg.imagenes?.centro ? `<meta property="og:image" content="${esc(url)}/publico/img/${esc(cfg.imagenes.centro)}">` : ''}` : ''}<script type="application/ld+json">${datosEstructurados(cfg, url)}</script>`)}
<body class="web" data-clinica="${esc(cfg.nombre)}"${/^\d+$/.test(cfg.pixelId ?? '') ? ` data-pixel="${cfg.pixelId}"` : ''}>${cuerpoWeb(cfg)}
<script type="module" src="/publico/web.js"></script></body></html>`;
}
/** Solo el chat, para incrustarlo con widget.js en una web que ya existe. */
export function paginaChat(cfg) {
  return `${cabeza(cfg, `Asistente de ${cfg.nombre}`, '<meta name="robots" content="noindex">')}<body class="web solo-chat" data-clinica="${esc(cfg.nombre)}"><script type="module" src="/publico/web.js"></script></body></html>`;
}
export function paginaCita(cfg, s, c) {
  const viva = c.estado === 'confirmada' && c.inicio > s.ahora(), t = s.tratamiento(c.tratamiento);
  return `${cabeza(cfg, `Tu cita en ${cfg.nombre}`, '<meta name="robots" content="noindex">')}<body class="web hoja"><main class="ficha-cita"><a class="marca" href="/">${esc(cfg.nombre)}</a>
<h1>${viva ? 'Tu cita está confirmada' : c.estado === 'cancelada' ? 'Esta cita está cancelada' : 'Esta cita ya ha pasado'}</h1>
<p class="grande">${esc(t?.nombre)}<br>${esc(s.cuando(c.inicio))}</p><p>${esc(cfg.direccion)}<br>${esc(cfg.comoLlegar)}</p>
${viva ? `<p>Código: <strong>${esc(c.codigo)}</strong></p><div class="acciones"><a class="boton" href="/cita/${c.token}/calendario.ics">Añadir al calendario</a><button class="enlace" type="button" data-cancelar="/cita/${c.token}/cancelar">Cancelar la cita</button></div><p role="status" data-estado></p>` : '<a class="boton" href="/#reservar">Reservar otra cita</a>'}</main><script type="module" src="/publico/web.js"></script></body></html>`;
}

export function textoLegal(cfg, cual) {
  const l = cfg.legal, meses = cfg.retencionMeses ?? 24;
  const T = {
    aviso: ['Aviso legal', `<p>Este sitio web pertenece a <strong>${esc(l.titular)}</strong>, NIF ${esc(l.nif)}, con domicilio en ${esc(l.domicilio)}. Contacto: ${esc(l.email)} y ${esc(cfg.telefono)}.</p>${l.registroSanitario ? `<p>Centro sanitario autorizado, registro n.º ${esc(l.registroSanitario)}.</p>` : ''}<h2>Información sobre tratamientos</h2><p>El contenido de esta web es informativo y no sustituye una valoración profesional. Los resultados varían según cada persona.</p><h2>Reservas</h2><p>Reservar no obliga a realizar el tratamiento ni supone un pago por adelantado. Puedes cambiar o cancelar tu cita en cualquier momento.</p>`],
    privacidad: ['Política de privacidad', `<h2>Quién trata tus datos</h2><p>${esc(l.titular)}, NIF ${esc(l.nif)}, ${esc(l.domicilio)}. Contacto: ${esc(l.email)}.</p>
<h2>Qué datos y para qué</h2><ul><li>Nombre, móvil y cita elegida, para gestionar tu reserva y enviarte la confirmación, los recordatorios y una petición de opinión después de la visita.</li><li>Los mensajes que escribes al asistente, para responderte.</li><li>Si lo aceptas expresamente, avisos cuando toque tu próxima sesión. Puedes darte de baja respondiendo BAJA.</li></ul><p>No uses el chat para enviar informes, fotografías ni información médica.</p>
<h2>Base legal</h2><p>La gestión de la cita se basa en las medidas que nos pides antes de prestarte el servicio; la petición de opinión, en nuestro interés legítimo por mejorar; los avisos comerciales, en tu consentimiento. Cuando el tratamiento reservado revele datos de salud, los tratamos para prestarte asistencia sanitaria.</p>
<h2>Quién más los ve</h2><p>Nuestros proveedores de alojamiento y de mensajería (WhatsApp, de Meta Platforms Ireland Ltd.), que pueden tratar datos fuera del Espacio Económico Europeo con las garantías previstas en el RGPD. No vendemos tus datos.</p>
<h2>Cuánto tiempo</h2><p>${meses} meses desde tu última cita en este sistema de reservas. La historia clínica se conserva aparte durante los plazos que marca la ley.</p>
<h2>Tus derechos</h2><p>Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad escribiendo a ${esc(l.email)}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>`],
    cookies: ['Política de cookies', `<p>Esta web guarda en tu navegador un identificador técnico para que el chat recuerde la conversación. Se borra al cerrar la pestaña y no necesita consentimiento.</p>${cfg.pixelId ? '<p>Solo si pulsas «Aceptar» cargamos el píxel de Meta, que mide si nuestros anuncios funcionan. No le enviamos qué tratamiento reservas, tu nombre ni tu teléfono.</p><p><button class="boton" type="button" data-revocar>Cambiar mi elección</button></p>' : '<p>No usamos cookies de publicidad ni de analítica.</p>'}`],
  };
  return T[cual];
}
export function paginaLegal(cfg, cual) {
  const [t, h] = textoLegal(cfg, cual);
  return `${cabeza(cfg, `${t} · ${cfg.nombre}`)}<body class="web hoja"><main class="legal"><a class="marca" href="/">${esc(cfg.nombre)}</a><h1>${t}</h1>${h}</main><script type="module" src="/publico/web.js"></script></body></html>`;
}
