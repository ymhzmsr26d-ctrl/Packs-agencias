// Conexión con la API oficial de WhatsApp (Cloud API de Meta) y con los formularios de anuncios (Lead Ads).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PLANTILLAS } from '../nucleo/plantillas.js';

const corta = (t, n) => t.length <= n ? t : `${t.slice(0, n - 1)}…`;

export class WhatsApp {
  constructor(env) {
    this.token = env.WHATSAPP_TOKEN; this.numero = env.WHATSAPP_PHONE_ID; this.idioma = env.WHATSAPP_IDIOMA || 'es_ES';
    this.base = `${env.GRAPH_URL || 'https://graph.facebook.com'}/${env.GRAPH_VERSION || 'v26.0'}`;
    this.tokenPagina = env.META_PAGE_TOKEN; this.simulado = !(this.token && this.numero);
  }
  async _pedir(ruta, { token = this.token, ...opciones } = {}) {
    const r = await fetch(`${this.base}/${ruta}`, { ...opciones, signal: AbortSignal.timeout(15_000), headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(`${j.error?.code ?? r.status}: ${j.error?.error_data?.details ?? j.error?.message ?? 'error de Meta'}`);
      e.reintentar = r.status === 429 || r.status >= 500 || [4, 80007, 130429, 131056].includes(j.error?.code);
      throw e;
    }
    return j;
  }
  async _enviar(cuerpo) {
    if (this.simulado) return `sim-${crypto.randomUUID()}`;
    const j = await this._pedir(`${this.numero}/messages`, { method: 'POST', body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', ...cuerpo }) });
    return j.messages?.[0]?.id ?? '';
  }
  /** Mensaje iniciado por la clínica: siempre con plantilla aprobada. */
  plantilla(m) {
    const p = PLANTILLAS[m.tipo], { vars, cargas } = JSON.parse(m.datos);
    const components = [{ type: 'body', parameters: vars.map(v => ({ type: 'text', text: String(v).replace(/\s+/g, ' ') })) }];
    p.botones.forEach((_, i) => components.push({ type: 'button', sub_type: 'quick_reply', index: String(i), parameters: [{ type: 'payload', payload: cargas[i] ?? p.botones[i][1] }] }));
    return this._enviar({ to: m.telefono, type: 'template', template: { name: p.nombre, language: { code: this.idioma }, components } });
  }
  /** Respuesta del asistente dentro de la conversación abierta (24 h desde el último mensaje del paciente). */
  respuesta(telefono, r, urlBase = '') {
    let texto = r.texto;
    if (r.enlace) texto += `\n\n${r.enlace.texto}: ${/^https?:/.test(r.enlace.url) ? '' : urlBase}${r.enlace.url}`;
    const o = r.opciones ?? [];
    if (!o.length) return this._enviar({ to: telefono, type: 'text', text: { body: texto.slice(0, 4000), preview_url: false } });
    if (o.length <= 3 && o.every(x => x.titulo.length <= 20 && !x.desc) && texto.length <= 1024) {
      return this._enviar({ to: telefono, type: 'interactive', interactive: { type: 'button', body: { text: texto }, action: { buttons: o.map(x => ({ type: 'reply', reply: { id: x.id, title: x.titulo } })) } } });
    }
    return this._enviar({ to: telefono, type: 'interactive', interactive: { type: 'list', body: { text: texto.slice(0, 4000) }, action: { button: 'Ver opciones', sections: [{ title: 'Opciones', rows: o.slice(0, 10).map(x => ({ id: x.id, title: corta(x.titulo, 24), ...(x.desc ? { description: corta(x.desc, 72) } : x.titulo.length > 24 ? { description: corta(x.titulo, 72) } : {}) })) }] } } });
  }
  async lead(id) {
    const j = await this._pedir(`${encodeURIComponent(id)}?fields=id,field_data,campaign_name,form_id`, { token: this.tokenPagina });
    const campos = Object.fromEntries((j.field_data ?? []).map(f => [f.name.toLowerCase(), f.values?.[0] ?? '']));
    const busca = re => Object.entries(campos).find(([k]) => re.test(k))?.[1] ?? '';
    return { externo: j.id, nombre: campos.full_name || [campos.first_name, campos.last_name].filter(Boolean).join(' ') || busca(/nombre|name/), telefono: busca(/phone|tel|movil|móvil/), tratamiento: busca(/trat|servicio|interes/), campana: j.campaign_name ?? '', origen: 'meta-ads' };
  }
}

export function firmaValida(cuerpo, cabecera, secreto) {
  if (!secreto || !cabecera?.startsWith('sha256=')) return false;
  const a = Buffer.from(cabecera.slice(7), 'hex'), b = createHmac('sha256', secreto).update(cuerpo).digest();
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Convierte el webhook de Meta en una lista sencilla de sucesos. */
export function leerWebhook(j, numero) {
  const r = [];
  for (const e of j?.entry ?? []) for (const c of e.changes ?? []) {
    const v = c.value ?? {};
    if (j.object === 'page' && c.field === 'leadgen' && v.leadgen_id) r.push({ clase: 'lead', id: String(v.leadgen_id) });
    if (j.object !== 'whatsapp_business_account' || (numero && v.metadata?.phone_number_id !== numero)) continue;
    for (const m of v.messages ?? []) {
      const i = m.interactive?.button_reply ?? m.interactive?.list_reply;
      r.push({ clase: 'mensaje', id: m.id, telefono: m.from, opcion: i?.id ?? m.button?.payload ?? '', texto: m.text?.body ?? i?.title ?? m.button?.text ?? '', otro: !['text', 'interactive', 'button'].includes(m.type) });
    }
    for (const s of v.statuses ?? []) if (s.status === 'failed') r.push({ clase: 'fallo', id: s.id, error: s.errors?.[0]?.title ?? 'no entregado' });
  }
  return r;
}
