// Para clínicas que ya tienen web. Se pega antes de </body>:
// <script src="https://TU-DOMINIO/widget.js" data-color="#4b1232" async></script>
(() => {
  const yo = document.currentScript, base = new URL(yo.src).origin, color = /^#[0-9a-f]{6}$/i.test(yo.dataset.color || '') ? yo.dataset.color : '#2b0d1e';
  const poner = () => {
    const b = document.createElement('button'), c = document.createElement('div');
    b.type = 'button'; b.textContent = yo.dataset.texto || 'Pide cita por chat'; b.setAttribute('aria-expanded', 'false');
    b.style.cssText = `position:fixed;right:18px;bottom:18px;z-index:2147483000;min-height:56px;padding:0 22px;border:0;border-radius:999px;background:${color};color:#fff;font:600 16px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.3);cursor:pointer`;
    c.style.cssText = 'position:fixed;right:18px;bottom:86px;z-index:2147483000;width:min(400px,calc(100vw - 36px));height:min(640px,calc(100dvh - 110px));border-radius:20px;overflow:hidden;box-shadow:0 16px 60px rgba(0,0,0,.35);background:#fff';
    c.hidden = true; c.style.display = 'none';
    b.onclick = () => {
      if (!c.firstChild) { const f = document.createElement('iframe'); f.src = `${base}/chat`; f.title = 'Asistente de citas'; f.style.cssText = 'width:100%;height:100%;border:0'; c.append(f); }
      c.hidden = !c.hidden; c.style.display = c.hidden ? 'none' : 'block'; b.setAttribute('aria-expanded', String(!c.hidden));
      b.textContent = c.hidden ? yo.dataset.texto || 'Pide cita por chat' : 'Cerrar';
    };
    document.body.append(c, b);
  };
  document.body ? poner() : addEventListener('DOMContentLoaded', poner);
})();
