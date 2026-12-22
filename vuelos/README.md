# Bajavuelo

Buscador de vuelos con avisos de bajada de precio e itinerarios por ciudad. «Bajavuelo» es un nombre provisional: comprueba dominio y marca antes de usarlo.

## Qué hace

- **Vuelos:** pregunta por todos los aeropuertos de cada ciudad, compara el billete de ida y vuelta con dos sueltos y enseña el precio de cada día del mes.
- **Favoritos:** avisa cuando el precio baja X euros, cuando cuesta menos de Y, o las dos cosas. Llega como notificación al móvil o al ordenador y queda en la aplicación. Sin registro.
- **Explorar:** los destinos más baratos desde una ciudad, con presupuesto.
- **Itinerario:** de 1 a 7 días en 12 ciudades, agrupado por zonas, con los cierres semanales y ajustado a la hora de los vuelos.

## Probarlo

Node 22.13 o superior, sin dependencias.

```bash
npm start      # http://localhost:3000, con precios inventados si no hay token
npm test
npm run demo   # crea demo.html, que funciona sin servidor
```

`demo.html` se abre con doble clic. En modo demostración, «Simular una bajada» en Favoritos dispara un aviso.

## Precios reales

1. Crea una cuenta gratuita en [Travelpayouts](https://www.travelpayouts.com) y únete al programa de Aviasales.
2. Copia el token (perfil, apartado «API token») y tu marcador.
3. Copia `.env.ejemplo` a `.env`, rellénalo y arranca con `node --env-file=.env src/servidor/index.js`.

**Sin probar con un token real:** la conexión sigue la documentación oficial y se ha probado con respuestas simuladas. Lo primero al tener el token es comparar varias rutas con Google Flights.

### Límites de esta fuente

- Son precios que otros usuarios de Aviasales han visto en los últimos días, **no una consulta en directo**. En rutas poco buscadas puede no haber ninguno, y un aviso puede llegar cuando la oferta ya ha volado. La aplicación lo dice y enlaza a Google Flights y Kayak.
- La [API en tiempo real](https://support.travelpayouts.com/hc/en-us/articles/30565016140434) de Aviasales exige 50.000 usuarios al mes. Para cambiar de fuente basta otra clase con el método `billetes` (ver `src/servidor/aviasales.js`).
- Límite de 600 consultas por minuto. Cada favorito distinto gasta entre 2 y 33 en cada revisión, según los aeropuertos y si hay vuelta.

## Publicarlo

Necesita un servidor siempre encendido (revisa precios cada hora), un disco persistente en `DATOS` y **https**, sin el que no hay notificaciones.

```bash
docker build -t bajavuelo . && docker run -p 3000:3000 --env-file .env -v bajavuelo:/datos bajavuelo
```

En iPhone las notificaciones solo funcionan si se añade la web a la pantalla de inicio; la aplicación lo explica. Antes de abrirla al público faltan el aviso legal y la política de privacidad con los datos del titular.

## Guías

Están en `src/nucleo/guias.js`. Son una selección propia de los sitios más habituales, no un dato de visitas. Los cierres y consejos se escribieron en diciembre de 2026 sin contrastar cada uno con su web oficial. La mayoría de las coordenadas se han contrastado con GeoNames.

Los nombres de ciudades y aerolíneas salen de Travelpayouts y OurAirports: `npm run catalogo` los actualiza.
