# Encontrar clientes

El objetivo ideal: **paga anuncios ahora mismo y pierde los contactos** porque no hay reserva, nadie contesta o la web falla en el móvil.

## Automático, con la Biblioteca de Anuncios de Meta

En la Unión Europea, la API oficial incluye también los anuncios comerciales. Necesitas un token personal y gratuito:

1. Confirma tu identidad en [facebook.com/ID](https://www.facebook.com/ID). Puede tardar unos días.
2. Entra en [facebook.com/ads/library/api](https://www.facebook.com/ads/library/api), acepta las condiciones y crea una app.
3. Genera un token en el Explorador de la API Graph. Dura poco: renuévalo cuando caduque.

```bash
cd prospeccion
META_ADS_TOKEN=... node anunciantes.js "clínica estética" "depilación láser" --ciudad Valencia
```

Crea `anunciantes.csv` ordenado: anuncios activos, días anunciándose, a dónde llevan, qué le falta a su web y enlace para ver sus anuncios. Descarta las grandes cadenas. `--ciudad` busca la palabra en el texto del anuncio, así que prueba también sin ella.

## A mano, sin token

1. Abre la [Biblioteca de Anuncios](https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ES&q=clinica%20estetica%20valencia) y cambia la búsqueda por sector y ciudad.
2. Apunta quien lleve más de 30 días con el mismo anuncio: tiene presupuesto y sigue pagando.
3. Añade nombre, web y número de anuncios a `candidatos.csv` y ejecuta `node auditar.js candidatos.csv`.

## Cómo se puntúa

La necesidad va de 0 a 100: web caída o sin terminar (20), sin reserva online (30), sin asistente (15), sin versión móvil (15), sin WhatsApp (10), sin https (10), lentitud (7) y fallos de posicionamiento o legales. Pagar anuncios suma prioridad.

Es una criba automática. **Comprueba cada fallo tú mismo antes de llamar**: algunas webs cargan el chat o la reserva después y pueden no detectarse. Tener el píxel de Meta indica que anuncian o anunciaron, no que lo hagan hoy.

`objetivos.md` tiene los cinco centros a los que llamar primero y `candidatos-auditados.csv`, el detalle de todos. Las webs se revisaron el 22/12/2026, **sin comprobar si tienen anuncios activos**.
