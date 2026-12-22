// Datos del negocio: edita solo este archivo para actualizar el sitio.
// Si cambias precios, nombres o la fecha final, cámbialos también en bot-telegram/bot.js.
window.TIENDA = {
  // WhatsApp con código de país (52 = México), solo dígitos.
  whatsapp: "529981236447",

  // Usuario de tu bot de Telegram, sin @ (ejemplo: "RegaloDeFiestasBot").
  // Mientras esté vacío, el botón de Telegram no aparece.
  telegram: "",

  productos: [
    { id: "a", nombre: "Asti espumoso con amenidades", precio: 550 },
    { id: "m", nombre: "Ménage à Trois tinto con amenidades", precio: 600 },
    { id: "da", nombre: "Solo Asti decorado", precio: 300 },
    { id: "dm", nombre: "Solo Ménage à Trois decorado", precio: 300 },
  ],
  maximoPorProducto: 20,

  // Último día de entrega de la temporada (AAAA-MM-DD).
  finTemporada: "2027-01-01",
};
