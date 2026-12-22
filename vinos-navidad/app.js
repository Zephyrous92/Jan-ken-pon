"use strict";
{
  const T = window.TIENDA;
  const $ = (id) => document.getElementById(id);
  const dinero = (n) => "$" + n.toLocaleString("es-MX");
  const DIA = 86400000;

  // Fechas siempre en hora local.
  const aFecha = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
  const aISO = (f) => [f.getFullYear(), String(f.getMonth() + 1).padStart(2, "0"), String(f.getDate()).padStart(2, "0")].join("-");
  const largo = (f) => f.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  const ahora = new Date();
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const fin = aFecha(T.finTemporada);
  const abierta = hoy <= fin;

  const producto = (id) => T.productos.find((p) => p.id === id);
  document.querySelectorAll("[data-precio]").forEach((e) => { e.textContent = dinero(producto(e.dataset.precio).precio); });
  $("desde").textContent = dinero(Math.min(...T.productos.map((p) => p.precio)));
  $("fin").textContent = fin.toLocaleDateString("es-MX", { day: "numeric", month: "long" });

  // Cuenta hacia Nochebuena
  {
    const anio = fin.getMonth() < 6 ? fin.getFullYear() - 1 : fin.getFullYear();
    const faltan = Math.round((new Date(anio, 11, 24) - hoy) / DIA);
    $("cuenta").textContent =
      !abierta ? "La temporada terminó. ¡Gracias por brindar con nosotros!" :
      faltan > 1 ? `Faltan ${faltan} días para Nochebuena` :
      faltan === 1 ? "Mañana es Nochebuena" :
      faltan === 0 ? "Hoy es Nochebuena" :
      `Disponible hasta el ${$("fin").textContent}`;
  }

  // Guirnalda de luces, dibujada al ancho real
  {
    const svg = $("luces");
    const dibujar = () => {
      const w = svg.clientWidth, n = Math.max(2, Math.round(w / 260)), paso = w / n;
      const caida = w < 820 ? 34 : 52;
      let cable = "M0 8", focos = "";
      for (let i = 0; i < n; i++) {
        const x = i * paso;
        cable += ` Q${x + paso / 2} ${8 + caida * 2} ${x + paso} 8`;
        for (let k = 0; k < 5; k++) {
          const t = (k + 0.5) / 5;
          const px = x + t * paso, py = 8 + 4 * caida * t * (1 - t);
          focos += `<g style="animation-delay:${-((i * 5 + k) * 0.73 % 3.6)}s"><rect x="${px - 3}" y="${py - 1}" width="6" height="7" rx="1"/><circle class="halo" cx="${px}" cy="${py + 13}" r="15"/><ellipse class="foco" cx="${px}" cy="${py + 13}" rx="5" ry="8"/></g>`;
        }
      }
      svg.innerHTML = `<path d="${cable}"/>${focos}`;
    };
    new ResizeObserver(dibujar).observe(svg);

    $("nieve").innerHTML = Array.from({ length: 26 }, () => {
      const s = 3 + Math.random() * 5, d = 11 + Math.random() * 12;
      return `<i style="left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-duration:${d}s;animation-delay:${-Math.random() * d}s"></i>`;
    }).join("");
  }

  // Videos: se reproducen al estar en pantalla, salvo que la persona los pause
  {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pausados = new Set();
    const vigia = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) v.pause();
      else if (!quieto && !pausados.has(v)) v.play().catch(() => {});
    }), { threshold: 0.25 });

    document.querySelectorAll("[data-video]").forEach((b) => {
      const v = $(b.dataset.video);
      const pintar = () => {
        b.classList.toggle("activo", !v.paused);
        b.setAttribute("aria-label", v.paused ? "Reproducir video" : "Pausar video");
      };
      v.addEventListener("play", pintar);
      v.addEventListener("pause", pintar);
      b.addEventListener("click", () => {
        if (v.paused) { pausados.delete(v); v.play().catch(() => {}); }
        else { pausados.add(v); v.pause(); }
      });
      vigia.observe(v);
    });

    $("sonido").addEventListener("click", (e) => {
      const v = $("v-fiesta");
      v.muted = !v.muted;
      e.currentTarget.textContent = v.muted ? "Activar sonido" : "Silenciar";
      e.currentTarget.setAttribute("aria-pressed", String(!v.muted));
      if (!v.muted) { pausados.delete(v); v.play().catch(() => {}); }
    });
  }

  // Pedido
  {
    const form = $("formulario");
    const CLAVE = "regalo-fiestas-pedido";
    const textos = ["nombre", "colonia", "direccion", "nota"];

    const especiales = { "12-24": "Nochebuena", "12-25": "Navidad", "12-31": "Fin de año", "01-01": "Año Nuevo" };
    const dias = [];
    for (let f = new Date(hoy); f <= fin && dias.length < 12; f = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1)) dias.push(f);
    $("dias").innerHTML = dias.map((f) => {
      const iso = aISO(f);
      const nombre = especiales[iso.slice(5)] || (+f === +hoy ? "Hoy" : f.toLocaleDateString("es-MX", { month: "short" }));
      return `<label><input type="radio" name="fecha" value="${iso}"><span>${f.toLocaleDateString("es-MX", { weekday: "short" })}<b>${f.getDate()}</b>${nombre}</span></label>`;
    }).join("") || "<p>La temporada de entregas terminó. ¡Nos vemos la próxima Navidad!</p>";
    $("enviar").disabled = !abierta;

    $("lineas").innerHTML = T.productos.map((p) => `<div class="linea">
      <label for="c-${p.id}"><b>${p.nombre}</b>${dinero(p.precio)}</label>
      <div class="contador">
        <button type="button" data-id="${p.id}" data-paso="-1" aria-label="Quitar: ${p.nombre}">−</button>
        <input id="c-${p.id}" name="productos" type="number" inputmode="numeric" min="0" max="${T.maximoPorProducto}" value="0">
        <button type="button" data-id="${p.id}" data-paso="1" aria-label="Agregar: ${p.nombre}">+</button>
      </div></div>`).join("");

    const numero = String(T.whatsapp).replace(/\D/g, "");
    const bot = String(T.telegram).replace(/^@/, "").trim();
    $("aviso-config").hidden = Boolean(numero);
    $("ir-wa").hidden = !numero;
    if (numero) {
      for (const id of ["pie-wa", "wa-directo"]) { $(id).href = `https://wa.me/${numero}`; $(id).hidden = false; }
      $("wa-directo").textContent = `WhatsApp ${numero.replace(/^52(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3")}`;
    }
    if (bot) {
      for (const id of ["pie-tg", "tg-directo"]) $(id).href = `https://t.me/${bot}`;
      $("tg-directo").textContent = "@" + bot;
      for (const id of ["pie-tg", "tg-bloque", "ir-tg", "tg-nota"]) $(id).hidden = false;
    }

    const piezas = (id) => Math.min(T.maximoPorProducto, Math.max(0, Math.floor(Number($("c-" + id).value)) || 0));
    const elegidos = () => T.productos.map((p) => ({ ...p, n: piezas(p.id) })).filter((p) => p.n);
    const total = () => elegidos().reduce((t, p) => t + p.n * p.precio, 0);
    const fecha = () => form.querySelector("[name=fecha]:checked")?.value || "";

    const actualizar = () => {
      const n = elegidos().reduce((t, p) => t + p.n, 0);
      $("desglose").textContent = n === 0 ? "Agrega al menos un regalo" : n === 1 ? "1 regalo" : `${n} regalos`;
      $("total").textContent = dinero(total());
      form.querySelectorAll("[data-paso]").forEach((b) => {
        const v = piezas(b.dataset.id);
        b.disabled = b.dataset.paso === "1" ? v >= T.maximoPorProducto : v <= 0;
      });
    };
    const guardar = () => {
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify({ c: Object.fromEntries(elegidos().map((p) => [p.id, p.n])), fecha: fecha(), t: textos.map((id) => $(id).value) }));
      } catch { /* sin almacenamiento, el formulario funciona igual */ }
    };
    const cambiar = (id, d) => {
      $("c-" + id).value = piezas(id) + d;
      $("c-" + id).value = piezas(id);
      marcar("productos", "");
      actualizar();
      guardar();
    };

    const marcar = (id, texto) => {
      $("e-" + id).textContent = texto;
      if (id !== "fecha" && id !== "productos") $(id).setAttribute("aria-invalid", String(Boolean(texto)));
    };
    try {
      const b = JSON.parse(sessionStorage.getItem(CLAVE));
      if (b) {
        T.productos.forEach((p) => { $("c-" + p.id).value = b.c[p.id] || 0; });
        textos.forEach((id, i) => { $(id).value = b.t[i] || ""; });
        const r = [...form.querySelectorAll("[name=fecha]")].find((x) => x.value === b.fecha);
        if (r) r.checked = true;
      }
    } catch { /* borrador ilegible: se empieza en blanco */ }
    actualizar();

    $("lineas").addEventListener("click", (e) => {
      const b = e.target.closest("[data-paso]");
      if (b) cambiar(b.dataset.id, Number(b.dataset.paso));
    });
    $("lineas").addEventListener("change", (e) => cambiar(e.target.id.slice(2), 0));
    document.querySelectorAll("[data-agregar]").forEach((b) => b.addEventListener("click", () => {
      cambiar(b.dataset.agregar, 1);
      $("pedido").scrollIntoView();
      $("c-" + b.dataset.agregar).focus({ preventScroll: true });
    }));

    form.addEventListener("input", (e) => {
      if ($("e-" + e.target.name)) marcar(e.target.name, "");
      actualizar();
      guardar();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!abierta) return;
      T.productos.forEach((p) => cambiar(p.id, 0));
      const errores = {
        productos: total() ? "" : "Agrega al menos un regalo.",
        fecha: fecha() ? "" : "Elige un día de entrega.",
        nombre: $("nombre").value.trim() ? "" : "Escribe tu nombre.",
        colonia: $("colonia").value.trim() ? "" : "Escribe la colonia y la ciudad.",
        direccion: $("direccion").value.trim() ? "" : "Escribe la calle y el número.",
        mayor: $("mayor").checked ? "" : "Solo vendemos a mayores de 18 años.",
      };
      Object.entries(errores).forEach(([id, t]) => marcar(id, t));
      const primero = Object.keys(errores).find((id) => errores[id]);
      if (primero) {
        (primero === "fecha" || primero === "productos" ? form.querySelector(`[name=${primero}]`) : $(primero)).focus();
        return;
      }

      const mensaje = [
        "Hola, quiero hacer un pedido:",
        "",
        ...elegidos().map((p) => `${p.n} × ${p.nombre}: ${dinero(p.n * p.precio)}`),
        `Total: ${dinero(total())} más envío`,
        "",
        `Entrega: ${largo(aFecha(fecha()))}`,
        `Nombre: ${$("nombre").value.trim()}`,
        `Colonia y ciudad: ${$("colonia").value.trim()}`,
        `Dirección: ${$("direccion").value.trim()}`,
        ...($("nota").value.trim() ? [`Nota: ${$("nota").value.trim()}`] : []),
        "Confirmo que soy mayor de 18 años.",
      ].join("\n");

      $("mensaje").textContent = mensaje;
      $("listo-p").textContent = numero
        ? "Revísalo y envíalo. Tu pedido queda confirmado cuando te respondamos."
        : "Revísalo y cópialo para enviarlo a la tienda. Aún no se ha enviado.";
      if (numero) $("ir-wa").href = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
      // El bot reconoce este código, por ejemplo a1_dm2_f20261224
      if (bot) $("ir-tg").href = `https://t.me/${bot}?start=${elegidos().map((p) => p.id + p.n).join("_")}_f${fecha().replaceAll("-", "")}`;
      $("copiar").textContent = "Copiar pedido";
      $("listo").showModal();
    });

    $("cerrar").addEventListener("click", () => $("listo").close());
    $("copiar").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      try {
        await navigator.clipboard.writeText($("mensaje").textContent);
        b.textContent = "Copiado";
      } catch {
        getSelection().selectAllChildren($("mensaje"));
        b.textContent = "Texto seleccionado, cópialo";
      }
    });
  }
}
