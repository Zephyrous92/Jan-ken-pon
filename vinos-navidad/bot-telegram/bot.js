// Asistente de Telegram de Regalo de Fiestas, para Cloudflare Workers.
// No guarda datos: el pedido viaja en los propios mensajes del chat.
//
// Secretos que se configuran en Cloudflare (nunca los escribas aquí):
//   TELEGRAM_TOKEN  el token que da @BotFather
//   CLAVE           una contraseña larga inventada por ti: letras, números, - y _
//   DUENO_ID        tu número de chat; el bot te lo dice con /id

// Mantén estos datos iguales a los de config.js
export const PRODUCTOS = [
  { id: "a", nombre: "Asti espumoso con amenidades", precio: 550 },
  { id: "m", nombre: "Ménage à Trois tinto con amenidades", precio: 600 },
  { id: "da", nombre: "Solo Asti decorado", precio: 300 },
  { id: "dm", nombre: "Solo Ménage à Trois decorado", precio: 300 },
];
export const MAXIMO = 20;
export const FIN = "2027-01-01";
const ZONA = "America/Cancun";

const dinero = (n) => "$" + n.toLocaleString("en-US");
const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
const largo = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const boton = (text, callback_data) => ({ text, callback_data });

const MENU = { inline_keyboard: [
  [boton("🎁 Hacer un pedido", "pedir")],
  [boton("Precios", "precios"), boton("Qué incluye", "incluye")],
  [boton("Entregas", "entregas"), boton("Maridaje", "maridaje")],
  [boton("Hablar con una persona", "persona")],
] };

const RESPUESTAS = {
  hola: "¡Hola! Soy el asistente de Regalo de Fiestas 🎄\nVendemos vinos con arreglo navideño a domicilio, solo a mayores de 18 años. ¿En qué te ayudo?",
  precios: "Precios por botella:\n\n" + PRODUCTOS.map((p) => `• ${p.nombre}: ${dinero(p.precio)}`).join("\n") + "\n\nEl envío se cotiza según tu zona.",
  incluye: "Con amenidades: botella decorada, mix de nueces y trufas de chocolate belga.\n\nSolo la botella: botella decorada, sin amenidades.\n\nLas amenidades contienen nueces y chocolate.",
  entregas: `Entregamos hasta el ${largo(FIN)}. Haz tu pedido con colonia y ciudad, y te confirmamos si llegamos, el costo de envío y la forma de pago.`,
  maridaje: "Ménage à Trois tinto: pavo, jamón glaseado, carnes rojas, quesos maduros y embutidos.\n\nAsti espumoso: panettone, turrones, trufas de chocolate y tartas de frutas.",
  persona: "Escribe tu mensaje aquí y se lo paso a la tienda. Te responden en este mismo chat en cuanto puedan.",
  recibido: "Ya le pasé tu mensaje a la tienda. Te responden aquí en cuanto puedan.",
  fin: "La temporada de entregas terminó. ¡Nos vemos la próxima Navidad!",
};

const TEMAS = [
  ["pedir", /\b(pedir|pedido|comprar|ordenar|quiero (un|una|dos|el|la))\b/],
  ["precios", /\b(precios?|cuesta|cuestan|cuanto|vale|costo)\b/],
  ["incluye", /\b(incluye|trae|contiene|amenidades|nueces|trufas|alergi\w*)\b/],
  ["entregas", /\b(entregan?|entregas?|envios?|domicilio|zona|llegan|horarios?|pagos?|tarjeta|efectivo|transferencia)\b/],
  ["maridaje", /\b(maridaje|acompanar|comida|cena)\b/],
  ["hola", /^\W*(hola|buen[oa]s|que tal|menu)\b/],
];
export const tema = (texto) => {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return TEMAS.find(([, r]) => r.test(t))?.[0];
};

// Lee códigos como a1_dm2_f20261224; devuelve null si algo no es válido.
export const leerPedido = (codigo) => {
  const lineas = [];
  let fecha = "";
  for (const parte of codigo.split("_")) {
    const f = /^f(\d{4})(\d{2})(\d{2})$/.exec(parte);
    if (f) { fecha = f.slice(1).join("-"); continue; }
    const m = /^([a-z]+)(\d{1,2})$/.exec(parte);
    const p = m && PRODUCTOS.find((x) => x.id === m[1]);
    const n = m ? Number(m[2]) : 0;
    if (!p || n < 1 || n > MAXIMO || lineas.some((x) => x.id === p.id)) return null;
    lineas.push({ ...p, n });
  }
  if (!lineas.length) return null;
  if (fecha && (Number.isNaN(Date.parse(fecha)) || fecha < hoy() || fecha > FIN)) fecha = "";
  return { lineas, fecha, codigo: [...lineas.map((l) => l.id + l.n), ...(fecha ? ["f" + fecha.replaceAll("-", "")] : [])].join("_") };
};
const resumen = (p) => [
  ...p.lineas.map((l) => `${l.n} × ${l.nombre}: ${dinero(l.n * l.precio)}`),
  `Total: ${dinero(p.lineas.reduce((t, l) => t + l.n * l.precio, 0))} más envío`,
  `Entrega: ${p.fecha ? largo(p.fecha) : "por definir"}`,
].join("\n");

async function atender(u, env) {
  const api = async (metodo, datos) => {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${metodo}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos),
    });
    const j = await r.json();
    if (!j.ok) console.error(metodo, j.description);
    return j;
  };
  const decir = (chat_id, text, reply_markup) => api("sendMessage", { chat_id, text, reply_markup });
  const dueno = String(env.DUENO_ID || "");

  const pedirDatos = (chat, p) => decir(chat,
    `Pedido ${p.codigo}\n\n${resumen(p)}\n\nResponde a este mensaje con:\n• Nombre\n• Calle, número y referencias\n• Colonia y ciudad\n• Teléfono${p.fecha ? "" : "\n• Día de entrega"}\n\nAl responder confirmas que tú y quien recibe son mayores de 18 años.`,
    { force_reply: true, input_field_placeholder: "Nombre, dirección, colonia, teléfono" });

  const responder = (chat, clave) => {
    if (clave !== "pedir") return decir(chat, RESPUESTAS[clave], clave === "persona" ? undefined : MENU);
    if (hoy() > FIN) return decir(chat, RESPUESTAS.fin);
    return decir(chat, "¿Qué regalo te gustaría?", { inline_keyboard: PRODUCTOS.map((p) => [boton(`${p.nombre} · ${dinero(p.precio)}`, "p:" + p.id)]) });
  };

  if (u.callback_query) {
    const { id, data = "", message } = u.callback_query;
    await api("answerCallbackQuery", { callback_query_id: id });
    if (!message || message.chat.type !== "private") return;
    const chat = message.chat.id;
    if (data.startsWith("p:")) {
      const prod = PRODUCTOS.find((p) => p.id === data.slice(2));
      if (prod) await decir(chat, `${prod.nombre}\n¿Cuántos?`, { inline_keyboard: [[1, 2, 3], [4, 5, 6]].map((f) => f.map((n) => boton(String(n), `n:${prod.id}${n}`))) });
    } else if (data.startsWith("n:")) {
      const p = leerPedido(data.slice(2));
      if (p) await pedirDatos(chat, p);
    } else if (data === "pedir" || Object.hasOwn(RESPUESTAS, data)) await responder(chat, data);
    return;
  }

  const m = u.message;
  if (!m || m.chat.type !== "private") return;
  const chat = m.chat.id;
  const texto = m.text || "";
  const citado = m.reply_to_message?.from?.is_bot ? m.reply_to_message.text || "" : "";

  if (texto === "/id") return void await decir(chat, `Tu número de chat es ${chat}`);

  // La tienda contesta: responder a un aviso del bot le llega al cliente.
  if (dueno && String(chat) === dueno) {
    const cliente = /^Cliente #(\d+)/.exec(citado)?.[1];
    if (cliente) {
      const r = await api("copyMessage", { chat_id: Number(cliente), from_chat_id: chat, message_id: m.message_id });
      return void await decir(chat, r.ok ? "Enviado al cliente ✓" : "No se pudo enviar. Es posible que el cliente haya bloqueado el bot.");
    }
  }

  const avisar = async (cuerpo) => {
    if (!dueno) return false;
    const quien = [m.from.first_name, m.from.username && "@" + m.from.username].filter(Boolean).join(" ");
    const r = await decir(dueno, `Cliente #${chat}\n${quien}\n\n${cuerpo}\n\nResponde a este mensaje para contestarle.`.slice(0, 4096));
    if (r.ok && !texto) await api("copyMessage", { chat_id: dueno, from_chat_id: chat, message_id: m.message_id });
    return r.ok;
  };
  const sinTienda = "Ahora no pude avisar a la tienda. Por favor escríbenos por WhatsApp: https://wa.me/529981236447";

  const inicio = /^\/start(?:\s+(\S+))?/.exec(texto);
  if (inicio) {
    const p = inicio[1] && leerPedido(inicio[1]);
    if (!p) return void await responder(chat, "hola");
    return void await (hoy() > FIN ? decir(chat, RESPUESTAS.fin) : pedirDatos(chat, p));
  }

  const codigo = /^Pedido (\S+)/.exec(citado)?.[1];
  const pedido = codigo && leerPedido(codigo);
  if (pedido && texto) {
    const ok = await avisar(`🎁 PEDIDO NUEVO\n${resumen(pedido)}\n\nDatos:\n${texto.slice(0, 3000)}`);
    return void await decir(chat, ok
      ? `¡Gracias! La tienda ya tiene tu pedido:\n\n${resumen(pedido)}\n\nQueda confirmado cuando te respondan por aquí con la disponibilidad, el envío y la forma de pago.`
      : sinTienda);
  }

  const clave = tema(texto);
  if (clave === "hola" || clave === "pedir") return void await responder(chat, clave);
  // Las dudas se contestan al momento y la tienda también las ve.
  const ok = await avisar(texto.slice(0, 3500) || "(envió un archivo)");
  if (clave) return void await responder(chat, clave);
  await decir(chat, ok ? RESPUESTAS.recibido : sinTienda, MENU);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!env.TELEGRAM_TOKEN || !env.CLAVE) return new Response("Faltan los secretos TELEGRAM_TOKEN y CLAVE.", { status: 500 });

    if (req.method === "POST") {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== env.CLAVE) return new Response("No autorizado", { status: 401 });
      const u = await req.json();
      // Se contesta de inmediato para que Telegram no repita el mensaje.
      ctx.waitUntil(atender(u, env).catch((e) => console.error(e)));
      return new Response("ok");
    }
    if (url.pathname === "/activar" && url.searchParams.get("clave") === env.CLAVE) {
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/setWebhook`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.origin + "/", secret_token: env.CLAVE, allowed_updates: ["message", "callback_query"] }),
      });
      const j = await r.json();
      return new Response(j.ok ? "Listo: tu bot está activo." : "Telegram respondió: " + j.description);
    }
    return new Response("Asistente de Regalo de Fiestas");
  },
};
