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

  document.querySelectorAll("[data-precio]").forEach((e) => { e.textContent = dinero(T.precio); });
  $("fin").textContent = fin.toLocaleDateString("es-MX", { day: "numeric", month: "long" });

  // Cuenta hacia Nochebuena
  {
    const faltan = Math.round((new Date(fin.getFullYear(), 11, 24) - hoy) / DIA);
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
    const form = $("formulario"), cantidad = $("cantidad");
    const CLAVE = "regalo-fiestas-borrador";
    const textos = ["nombre", "colonia", "direccion", "nota"];
    cantidad.max = T.maximoPorPedido;

    const especiales = { "12-24": "Nochebuena", "12-25": "Navidad", "12-31": "Fin de año" };
    const dias = [];
    for (let f = new Date(hoy); f <= fin && dias.length < 10; f = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1)) dias.push(f);
    $("dias").innerHTML = dias.map((f) => {
      const iso = aISO(f);
      const nombre = especiales[iso.slice(5)] || (+f === +hoy ? "Hoy" : f.toLocaleDateString("es-MX", { month: "short" }));
      return `<label><input type="radio" name="fecha" value="${iso}"><span>${f.toLocaleDateString("es-MX", { weekday: "short" })}<b>${f.getDate()}</b>${nombre}</span></label>`;
    }).join("") || "<p>La temporada de entregas terminó. ¡Nos vemos la próxima Navidad!</p>";
    $("enviar").disabled = !abierta;

    const numero = String(T.whatsapp).replace(/\D/g, "");
    $("aviso-config").hidden = Boolean(numero);
    $("ir-wa").hidden = !numero;
    if (numero) { $("pie-wa").href = `https://wa.me/${numero}`; $("pie-wa").hidden = false; }

    const piezas = () => Math.min(T.maximoPorPedido, Math.max(1, Math.floor(Number(cantidad.value)) || 1));
    const fecha = () => form.querySelector("[name=fecha]:checked")?.value || "";

    const actualizar = () => {
      const n = piezas();
      $("desglose").textContent = `${n} ${n === 1 ? "regalo" : "regalos"} × ${dinero(T.precio)}`;
      $("total").textContent = dinero(n * T.precio);
      $("menos").disabled = n <= 1;
      $("mas").disabled = n >= T.maximoPorPedido;
    };
    const guardar = () => {
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify({ n: piezas(), fecha: fecha(), t: textos.map((id) => $(id).value) }));
      } catch { /* sin almacenamiento, el formulario funciona igual */ }
    };
    const cambiar = (d) => { cantidad.value = piezas() + d; cantidad.value = piezas(); actualizar(); guardar(); };

    try {
      const b = JSON.parse(sessionStorage.getItem(CLAVE));
      if (b) {
        cantidad.value = b.n;
        textos.forEach((id, i) => { $(id).value = b.t[i] || ""; });
        const r = [...form.querySelectorAll("[name=fecha]")].find((x) => x.value === b.fecha);
        if (r) r.checked = true;
      }
    } catch { /* borrador ilegible: se empieza en blanco */ }
    actualizar();

    $("menos").addEventListener("click", () => cambiar(-1));
    $("mas").addEventListener("click", () => cambiar(1));
    cantidad.addEventListener("change", () => cambiar(0));

    const marcar = (id, texto) => {
      $("e-" + id).textContent = texto;
      if (id !== "fecha") $(id).setAttribute("aria-invalid", String(Boolean(texto)));
    };
    form.addEventListener("input", (e) => {
      if ($("e-" + e.target.name)) marcar(e.target.name, "");
      actualizar();
      guardar();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!abierta) return;
      cambiar(0);
      const errores = {
        fecha: fecha() ? "" : "Elige un día de entrega.",
        nombre: $("nombre").value.trim() ? "" : "Escribe tu nombre.",
        colonia: $("colonia").value.trim() ? "" : "Escribe la colonia y la ciudad.",
        direccion: $("direccion").value.trim() ? "" : "Escribe la calle y el número.",
        mayor: $("mayor").checked ? "" : "Solo vendemos a mayores de 18 años.",
      };
      Object.entries(errores).forEach(([id, t]) => marcar(id, t));
      const primero = Object.keys(errores).find((id) => errores[id]);
      if (primero) {
        (primero === "fecha" ? form.querySelector("[name=fecha]") : $(primero)).focus();
        return;
      }

      const n = piezas();
      const mensaje = [
        "Hola, quiero hacer un pedido:",
        "",
        `${n} × ${T.producto}`,
        `Total: ${dinero(n * T.precio)} más envío`,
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
