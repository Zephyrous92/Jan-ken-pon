# Bot de Telegram

Responde solo a cualquier hora, toma pedidos y te los manda a tu chat. Si **respondes** a un aviso del bot, tu mensaje le llega al cliente.

## Activarlo

1. **Crea el bot.** En Telegram abre [@BotFather](https://t.me/BotFather), envía `/newbot` y sigue los pasos. Te da un usuario (termina en `bot`) y un token. El token es una contraseña: no lo compartas ni lo subas a GitHub.
2. **Crea el servidor.** En [Cloudflare](https://dash.cloudflare.com) abre una cuenta, crea un Worker nuevo, reemplaza su código por todo el contenido de `bot.js` y publícalo.
3. **Agrega los secretos.** En la configuración del Worker, sección de variables y secretos, agrega como *Secret*:
   - `TELEGRAM_TOKEN`: el token de BotFather.
   - `CLAVE`: una contraseña larga inventada por ti (solo letras, números, `-` y `_`).
4. **Actívalo.** Abre en tu navegador `https://TU-WORKER.workers.dev/activar?clave=TU_CLAVE`. Debe decir "Listo".
5. **Recibe los pedidos.** Envía `/id` a tu bot y guarda el número que responde como otro secreto, `DUENO_ID`.
6. **Muéstralo en el sitio.** Escribe el usuario del bot en `telegram`, dentro de `../config.js`.

Haz un pedido de prueba desde otra cuenta antes de anunciarlo.

Los precios y la fecha final están en `bot.js` y en `../config.js`: cámbialos en los dos.
