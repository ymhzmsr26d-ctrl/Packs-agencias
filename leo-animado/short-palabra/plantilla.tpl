<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=1080, height=1920" />
<title>¿Y si perdieras 1 € por cada PALABRA?</title>
<script src="assets/gsap.min.js"></script>
<style>
@font-face { font-family: "Lilita One"; src: url("assets/fonts/lilita-one-latin-400-normal.woff2") format("woff2"); }
html, body { margin: 0; background: #8fd0f5; }
#root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
#stage { position: absolute; inset: 0; width: 1080px; height: 1920px; font-family: "Lilita One"; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="@@DUR@@" data-width="1080" data-height="1920">
<svg id="stage" class="clip" data-start="0" data-duration="@@DUR@@" data-track-index="0" data-layout-allow-overflow viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#4a9fe8"/><stop offset="1" stop-color="#d9f0ff"/></linearGradient>
<linearGradient id="skin"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#fff1e4"/><stop offset="1" stop-color="#fbd3c3"/></linearGradient>
<linearGradient id="redg" x2="0" y2="1"><stop offset="0" stop-color="#ff2e2e"/><stop offset="1" stop-color="#ff8f7a" stop-opacity=".35"/></linearGradient>
<linearGradient id="pup" x2="0" y2="1"><stop offset="0" stop-color="#1f1450"/><stop offset="1" stop-color="#6a58c9"/></linearGradient>
<linearGradient id="hairg" x2="1" y2="1"><stop offset="0" stop-color="#8a6240"/><stop offset="1" stop-color="#53351f"/></linearGradient>
<linearGradient id="hood" x2="1" y2="1"><stop offset="0" stop-color="#3f7bf5"/><stop offset="1" stop-color="#2450be"/></linearGradient>
<linearGradient id="win" x2="1" y2="1"><stop offset="0" stop-color="#cdeeff"/><stop offset="1" stop-color="#6aa9d8"/></linearGradient>
<linearGradient id="shop" x2="0" y2="1"><stop offset="0" stop-color="#4b5f8e"/><stop offset="1" stop-color="#ffd99a"/></linearGradient>
<linearGradient id="road" x2="0" y2="1"><stop offset="0" stop-color="#565068"/><stop offset="1" stop-color="#6d6680"/></linearGradient>
<linearGradient id="pave" x2="0" y2="1"><stop offset="0" stop-color="#d9c9bd"/><stop offset=".5" stop-color="#b9a5a2"/><stop offset="1" stop-color="#8d7a86"/></linearGradient>
<linearGradient id="busg" x2="0" y2="1"><stop offset="0" stop-color="#ff7a3d"/><stop offset="1" stop-color="#d43f2c"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".48" r=".75"><stop offset=".6" stop-color="#1c0d3a" stop-opacity="0"/><stop offset="1" stop-color="#1c0d3a" stop-opacity=".5"/></radialGradient>
</defs>
<rect width="1080" height="1920" fill="url(#sky)"/>
<g id="bgblur"><g id="far"></g><g id="blds"></g><g id="gnd"></g><g id="pan"></g><g id="mid"></g></g>
<g id="act"></g>
<rect id="vigrect" width="1080" height="1920" fill="url(#vig)"/>
<rect id="flash" width="1080" height="1920" fill="#fff" opacity="0"/>
<g id="scr"></g>
</svg>
@@AUDIO@@
</div>
<script>
@@JS@@
const clock = { t: 0 };
const tl = gsap.timeline({ paused: true });
tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
render(0);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body>
</html>
