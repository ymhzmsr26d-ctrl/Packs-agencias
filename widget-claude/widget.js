// Habla con Claude: a chat in two kinds of bubbles. The big one is Claude's answer, the buttons are what the person can say next.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, WIDE = { maxWidth: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FFBFDC", "#3E162B"), WELL = P("#FFA3CF", "#5E2844"), INK = P("#331123", "#FFECF4"), GRAY = P("#331123BF", "#FFECF4B8"), ACCENT = P("#800953", "#FFA9D2");
const NEW_CHAT = "https://claude.ai/new";

// What one can say first: [short label, whole question]
const STARTERS = [["Sorpresa", "Cuéntame algo curioso"], ["¿Qué ceno?", "¿Qué ceno hoy?"], ["Una idea", "Dame una idea para un vídeo"]];
const TOPICS = [["Ordenar la tarde", "Planifica mi tarde en tres pasos"], ["Un consejo", "¿Cómo me concentro mejor?"], ["Una historia", "Cuéntame un cuento de un minuto"], ["Aprender algo", "Explícame qué es la inflación"], ["Un reto", "Ponme un acertijo corto"], ["Moverme un poco", "Dame tres estiramientos fáciles"]];
const HELLO = "Hola, ¿de qué hablamos?";

const SYSTEM = `Eres Claude y hablas con una persona desde un widget de su iPhone. Responde en el idioma de su pregunta, con calidez y al grano, en texto sin formato.
No puedes consultar internet ni sus archivos: si hace falta un dato actual, dilo. No des dosis de medicamentos; ante una urgencia, remite a su médico o a emergencias.
No repitas contraseñas, claves, números de cuenta ni documentos de identidad.
Contesta SOLO con un objeto JSON, sin nada más:
{"a": [cuatro versiones completas de la misma respuesta: máximo 45, 105, 185 y 400 caracteres], "n": [[etiqueta de máximo 13 caracteres, frase de máximo 32 caracteres], dos parejas más]}
En "n" van tres cosas distintas que la persona podría decirte a continuación, escritas en su voz. Si le haces una pregunta, son sus posibles respuestas.`;

// Keeps a text within n letters: whole sentences if it can, else whole words
const clip = (text, n) => {
  const s = String(text ?? "").replace(/[*_#`]/g, "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const head = s.slice(0, n), stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "), head.lastIndexOf("! "));
  return stop > n * 0.4 ? head.slice(0, stop + 1) : head.slice(0, Math.max(head.lastIndexOf(" "), 1)).replace(/[,;:.]$/, "") + "…";
};
const MORE = [["Dime más", "Cuéntame más"], ["Un ejemplo", "Ponme un ejemplo"], ["¿Por qué?", "¿Y eso por qué?"]];
const readAnswer = raw => {
  let o = null;
  try { o = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); } catch { o = null; }
  const a = Array.isArray(o?.a) && o.a.length ? o.a : [raw], whole = a[a.length - 1];
  const next = (Array.isArray(o?.n) ? o.n : []).filter(p => Array.isArray(p) && p[0] && p[1]).map(p => [clip(p[0], 13), clip(p[1], 34)]);
  return { a: [48, 112, 195, 420].map((n, i) => clip(a[i] ?? whole, n)), n: [...next, ...MORE].slice(0, 3) };
};
const chatOf = s => [s.mine, ...s.turns].filter(t => t && t.at > s.since).sort((x, y) => x.at - y.at);
const askClaude = async (ctx, q, before) => {
  const said = before.slice(-4).map(t => "Persona: " + t.q + "\nClaude: " + t.a[2]).join("\n");
  const when = new Intl.DateTimeFormat("es", { dateStyle: "full", timeStyle: "short", timeZone: ctx.timeZone }).format(new Date(ctx.now));
  const raw = await claude.ask("Ahora es " + when + ".\n" + (said ? "Conversación hasta ahora:\n" + said + "\n" : "") + "Persona: " + q, { system: SYSTEM, maxTokens: 900 });
  return { q, ...readAnswer(raw), at: ctx.now };
};

// The bubble: one flat shape with its tail at the lower left. h counts the tail.
const bubble = (w, h, tail, ...kids) => {
  const r = 16, m = Math.min(w, h), b = h - tail, x = v => v / w, y = v => v / h, arc = (cx, cy, from) => ["A", x(cx), y(cy), r / m, from, from + 90];
  const d = [["M", x(r), 0], ["L", x(w - r), 0], arc(w - r, r, 270), ["L", 1, y(b - r)], arc(w - r, b - r, 0), ["L", x(38), y(b)], ["L", x(20), 1], ["L", x(20), y(b)], ["L", x(r), y(b)], arc(r, b - r, 90), ["L", 0, y(r)], arc(r, r, 180), ["Z"]];
  return ZStack({ align: "topLeading", width: w, height: h }, Path({ d, width: w, height: h, fill: WELL }), HStack({ align: "top", spacing: 4, width: w, height: b }, kids));
};
const words = (s, font, lines, o = {}) => Text(s, { font, weight: font > 15 ? "bold" : "regular", color: INK, lineLimit: lines, lineGap: font > 13 ? 3 : 1, ...FULL, frameAlign: "leading", accentable: true, padding: { horizontal: 12, vertical: 10 }, ...o });
const say = ([label, q], text, first, h, o = {}) => Button({ action: "ask", args: { q } }, Text(text, { font: h > 34 ? 15 : 13, weight: "semibold", color: first ? GROUND : INK, lineLimit: 1, ...WIDE, height: h, padding: { horizontal: 8 }, clip: "capsule", ...(first ? { background: ACCENT } : { border: { color: { color: INK, opacity: 0.3 }, width: 1 } }), ...o }));
const mark = (name, label) => Icon(name, { label, font: 17, color: INK, width: 32, height: 32, clip: "circle", border: { color: { color: INK, opacity: 0.3 }, width: 1 } });
const write = () => Link(NEW_CHAT, mark("pencil-simple", "Escribir a Claude"));
const fresh = () => Button({ action: "fresh" }, mark("plus", "Nueva conversación"));

widget = {
  layout: 2,
  settings: { text: { title: "Tu pregunta", type: "text", default: "", reload: true } },
  perSettings: ["mine"],
  initialState: { mine: null, turns: [], since: 0, view: 0 },
  // A question typed in Edit Widget is asked once, as soon as it is typed
  async load(ctx) {
    const q = settingsOf(ctx).text.trim();
    if (!q || ctx.state.mine?.q === q) return;
    ctx.state.mine = await askClaude(ctx, q, []);
  },
  actions: {
    async ask(ctx, args) {
      const s = ctx.state, chat = chatOf(s), upTo = s.view ? chat.filter(t => t.at <= s.view) : chat;
      const turn = await askClaude(ctx, args.q, upTo);
      s.turns = [...s.turns, turn].slice(-8);
      s.view = 0;
    },
    fresh(ctx) { ctx.state.since = ctx.now; ctx.state.turns = []; ctx.state.view = 0; },
    show(ctx, args) { ctx.state.view = args.at; },
  },
  leftOut: { small: ["fresh", "show"], medium: ["show"], large: ["show"] },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, chat = chatOf(s), now = chat.find(t => t.at === s.view) ?? chat[chat.length - 1], next = now ? now.n : STARTERS;
    const W = ctx.width - 32, H = ctx.height - 32, root = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, spacing: 0, ...FULL };

    if (f === "small") return VStack({ ...root, align: "leading" },
      bubble(W, H - 36, 8, now ? words(now.a[0], 13, 4) : words(HELLO, 17, 3)), Spacer({ minLength: 4 }),
      HStack({ spacing: 8, height: 32 }, now ? say(MORE[0], "Dime más", true, 32) : say(STARTERS[0], "Sorpresa", true, 32), write()));

    if (f === "medium") return VStack({ ...root, align: "leading" },
      bubble(W, H - 36, 8, now ? words(now.a[1], now.a[1].length > 72 ? 13 : 15, now.a[1].length > 72 ? 4 : 3) : words(HELLO, 20, 2), now ? VStack({ padding: { top: 8, trailing: 8 } }, fresh()) : null), Spacer({ minLength: 4 }),
      HStack({ spacing: 8, height: 32 }, say(next[0], next[0][0], true, 32), say(next[1], next[1][0], false, 32), write()));

    const wide = f === "extraWide", colW = wide ? (W - 32) / 2 : W, bodyH = wide ? H - 40 : 154;
    const head = HStack({ spacing: 8, height: 32, width: colW }, write(), now ? fresh() : null,
      Text(now ? clip(now.q, 52) : "Escribe o elige un tema", { font: 13, color: GRAY, lineLimit: 2, lineGap: 0, textAlign: "trailing", ...WIDE, frameAlign: "trailing", padding: { trailing: 4 } }));
    const answer = bubble(colW, bodyH, 10, now ? words(now.a[wide ? 3 : 2], 15, wide ? 11 : 6) : words(HELLO, 28, 3));
    const replies = VStack({ spacing: 8, width: colW }, next.map((p, i) => say(p, p[1], i === 0, 36)));
    if (f === "large") return VStack({ ...root, align: "leading" }, head, Spacer({ minLength: 8 }), answer, Spacer({ minLength: 4 }), replies);

    // The larger sizes add what was said before, and more topics
    const row = (title, line, action, args) => Button({ action, args }, HStack({ spacing: 8, height: 50, ...WIDE, padding: { horizontal: 4 } },
      VStack({ align: "leading", spacing: 4, ...LEFT }, Text(title, { font: 15, weight: "semibold", color: INK, lineLimit: 1 }), Text(line, { font: 13, color: GRAY, lineLimit: 1 })),
      Icon("caret-right", { font: 13, color: GRAY })));
    const more = List({ id: "temas", spacing: 0 }, Header({ height: 32, padding: { horizontal: 4 } }, Text("Otros temas", { font: 17, weight: "semibold", color: INK, lineLimit: 1, minScale: 0.8, ...LEFT })),
      chat.filter(t => t !== now).reverse().map(t => row(clip(t.q, 30), clip(t.a[0], 38), "show", { at: t.at })),
      TOPICS.map(p => row(p[0], p[1], "ask", { q: p[1] })));
    if (wide) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ spacing: 8, align: "leading" }, head, answer), VStack({ spacing: 12, width: colW, maxHeight: "infinity" }, replies, more));
    return VStack({ ...root, align: "leading" }, head, Spacer({ minLength: 8, maxHeight: 8 }), answer, Spacer({ minLength: 4, maxHeight: 4 }), replies, Spacer({ minLength: 12, maxHeight: 12 }), more);
  },
};
