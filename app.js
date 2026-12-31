{
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const pesos = (n) => "$ " + n.toLocaleString("es-AR");
  const valor = (p, n = 1) => p.precio ? pesos(p.precio * n) : "Consultar precio"; // precio 0: todavía sin definir
  const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

  // Unidades disponibles. Si el administrador no cargó un número, no hay límite.
  const quedan = (p, color) => p.stock?.[color || ""] ?? (color || !p.colores ? Infinity : p.colores.reduce((s, c) => s + quedan(p, c), 0));
  const TIENDA = PRODUCTOS.filter((p) => !p.oculto); // sin los que el administrador ocultó
  let categoria = "Todos";
  const elegido = {}; // color marcado en cada tarjeta: { idProducto: "Azul" }
  let ajustado = false; // el pedido guardado tenía más unidades que las que quedan
  let pedido = {}; // { "idProducto|Color": cantidad }
  try {
    const guardado = JSON.parse(localStorage.getItem("lilas-pedido")) || {};
    for (const clave in guardado) {
      const [id, color] = clave.split("|");
      const p = TIENDA.find((x) => x.id == id);
      const n = Math.min(999, Math.floor(Number(guardado[clave])));
      if (!p || !(n > 0) || (color && !p.colores?.includes(color))) continue;
      const suyas = Object.keys(pedido).reduce((s, k) => s + (k.split("|")[0] == id ? pedido[k] : 0), 0);
      const hay = Math.min(n, quedan(p, color), quedan(p) - suyas);
      if (hay < n) ajustado = true;
      if (hay > 0) pedido[`${p.id}|${color || ""}`] = hay;
    }
  } catch {}

  const imagen = (p) => `<img src="fotos/${esc(p.fotos[0])}" alt="" loading="lazy">`;
  // Fotos que se deslizan con el dedo, con flechas para el mouse.
  const galeria = (p) => `<div class="imagen galeria">
          <div class="tira">${p.fotos.map((f, i) => `<img src="fotos/${esc(f)}" alt="${esc(p.nombre)}, foto ${i + 1}" loading="lazy" draggable="false">`).join("")}</div>
          ${p.fotos.length > 1 ? `<button class="paso" type="button" data-paso="-1" aria-label="Foto anterior" hidden><svg viewBox="0 0 12 20"><path d="M10 2 2 10l8 8"/></svg></button>
          <button class="paso" type="button" data-paso="1" aria-label="Foto siguiente"><svg viewBox="0 0 12 20"><path d="m2 2 8 8-8 8"/></svg></button>
          <div class="puntos" aria-hidden="true">${p.fotos.map((_, i) => `<i${i ? "" : ' class="activo"'}></i>`).join("")}</div>` : ""}
          ${p.promo ? `<p class="promo">Llevá ${p.promo.cantidad} <b>${pesos(p.promo.precio)}</b></p>` : ""}
        </div>`;
  const punto = (c) => `<i style="background:${esc(COLORES[c] || "#ccc")}"></i>`;

  // Unidades pedidas de un producto, sumando todos sus colores.
  const unidades = (id) => Object.keys(pedido).reduce((s, k) => s + (k.split("|")[0] == id ? pedido[k] : 0), 0);
  // La promo se aplica cada vez que se completa, aunque sean colores distintos.
  const ahorro = (p) => p.promo ? Math.floor(unidades(p.id) / p.promo.cantidad) * (p.promo.cantidad * p.precio - p.promo.precio) : 0;
  const sePuede = (p, color) => (pedido[`${p.id}|${color || ""}`] || 0) < quedan(p, color) && unidades(p.id) < quedan(p);
  function estado(p) {
    const color = elegido[p.id], n = quedan(p, color), en = color ? ` en ${esc(color)}` : "";
    if (!n) return `<span class="no">Sin stock${en}</span>`;
    if (n === Infinity || (p.colores && !color)) return "";
    return n > 3 ? `<span>Hay stock${en}</span>` : `<span class="pocas">${n > 1 ? `Últimas ${n}` : "Última"}${en}</span>`;
  }
  const controles = (p) => {
    const hay = sePuede(p, elegido[p.id]);
    const n = unidades(p.id), nombre = esc(p.nombre);
    return n ? `<div class="cuenta" role="group" aria-label="Cantidad de ${nombre}">
          <button type="button" data-restar="${p.id}" aria-label="Quitar uno de ${nombre}">−</button><span aria-live="polite">${n}</span>
          <button type="button" data-agregar="${p.id}" aria-label="Sumar uno de ${nombre}"${hay ? "" : " disabled"}>+</button></div>`
      : !hay ? `<button class="boton agregar" type="button" disabled>Sin stock</button>`
      : `<button class="boton agregar" type="button" data-agregar="${p.id}" aria-label="Agregar ${nombre}">Agregar</button>`;
  };

  // Dibujos del menú. Una sección nueva que no esté acá lleva la etiqueta.
  const DIBUJOS = {
    "baño": '<path d="M5 25h38v4a10 10 0 0 1-10 10H15A10 10 0 0 1 5 29zM13 39l-2 4M35 39l2 4M9 25V11a5 5 0 0 1 10-1"/><path d="M15 13q4-5 8 0z"/><circle cx="30" cy="17" r="2.500"/><circle cx="36" cy="12" r="1.800"/>',
    "dormitorio": '<path d="M5 40V11M5 34h38M43 40V28a6 6 0 0 0-6-6H20v12M5 22h15"/><rect x="8.500" y="16" width="9" height="6" rx="2.500"/><path d="M36 6a5 5 0 1 0 5 7 6 6 0 0 1-5-7z"/>',
    "cortinas": '<path d="M4 8h40M8 8v33h8c1-10 4-20 7-33M40 8v33h-8c-1-10-4-20-7-33M13 8c0 9-1 16-1 24M35 8c0 9 1 16 1 24"/><circle cx="4" cy="8" r="1.500"/><circle cx="44" cy="8" r="1.500"/>',
    "cocina": '<path d="M9 21h30v14a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6zM9 26H4M39 26h5M7 21h34M21 21v-3h6v3M17 12c-3-3 3-4 0-7M24 12c-3-3 3-4 0-7M31 12c-3-3 3-4 0-7"/>',
    "ropa interior": '<path d="M6 14h36l-2 9c-7 1-11 6-12 13h-8C19 29 15 24 8 23zM7 18.500h34"/><path d="M24 24c-2-3-5-1-3 1.500l3 2.500 3-2.500c2-2.500-1-4.500-3-1.500z"/>',
    "regalos": '<path d="M8 22h32v20H8zM5 14h38v8H5zM24 14v28M24 14c-4-10-14-9-12-3 1 3 7 3 12 3zM24 14c4-10 14-9 12-3-1 3-7 3-12 3z"/>',
    "calzado": '<path d="M15 5c6 0 8 6 7 14-1 7 0 11-1 17-1 8-11 8-12 0-1-6-2-9-2-17C7 11 10 5 15 5zM33 5c5 0 8 6 8 14 0 8-1 11-2 17-1 8-11 8-12 0-1-6 0-10-1-17-1-8 1-14 7-14zM15 13c-1 5-3 8-6 10M15 13c1 5 3 8 6 10M33 13c-1 5-3 8-6 10M33 13c1 5 3 8 6 10"/>',
  };
  const dibujo = (c) => `<svg viewBox="0 0 48 48" aria-hidden="true">${DIBUJOS[c.toLowerCase()]
    || '<path d="M6 8h17l19 19-15 15L6 23z"/><circle cx="15" cy="16" r="3"/>'}</svg>`;

  function mostrarCategorias() {
    const todas = ["Todos", ...new Set(TIENDA.map((p) => p.categoria))];
    $("categorias").innerHTML = todas.map((c) =>
      `<button type="button" data-categoria="${esc(c)}" aria-pressed="${c === categoria}"><span class="redondo">${c === "Todos"
        ? `<img class="mariposa" src="fotos/logo-mariposa-grande.png" alt="">` : dibujo(c)}</span>${esc(c)}</button>`).join("");
  }

  const colores = (p) => !p.colores ? "" : `<div class="colores" role="group" aria-label="Color de ${esc(p.nombre)}">
          <p>Color: <span>${esc(elegido[p.id] || "elegí uno")}</span></p>
          ${p.colores.map((c) => `<button type="button" data-color="${esc(c)}" aria-pressed="${elegido[p.id] === c}"${quedan(p, c) ? "" : ' class="agotado"'} aria-label="${esc(c)}${quedan(p, c) ? "" : ", sin stock"}" title="${esc(c)}${quedan(p, c) ? "" : " (sin stock)"}">${punto(c)}</button>`).join("")}
        </div>`;
  const compra = (p) => `<p class="detalle">${esc(p.detalle || "")}</p>
        ${colores(p)}
        <p class="stock" role="status" data-estado="${p.id}">${estado(p)}</p>
        <p class="precio">${valor(p)}</p>
        <div class="comprar" data-comprar="${p.id}">${controles(p)}</div>`;
  const tarjeta = (p) => `
      <li${quedan(p) ? "" : ' class="sin-stock"'} data-producto="${p.id}">
        ${galeria(p)}
        <div class="datos"><h3><button class="abrir" type="button" data-abrir>${esc(p.nombre)}</button></h3>
        ${compra(p)}</div>
      </li>`;

  // Ficha del producto en grande.
  function abrirFicha(id, foto = 0) {
    const p = TIENDA.find((x) => x.id == id);
    $("ficha").innerHTML = `<div class="ficha" data-producto="${p.id}">
        ${galeria(p)}
        <div class="ficha-datos"><h2 id="titulo-ficha">${esc(p.nombre)}</h2>
        ${compra(p)}</div>
        <button class="cerrar" type="button" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 20 20"><path d="m3 3 14 14M17 3 3 17"/></svg></button>
      </div>`;
    $("ficha").showModal();
    const tira = $("ficha").querySelector(".tira");
    tira.scrollLeft = foto * tira.clientWidth;
  }

  function mostrarProductos() {
    const texto = simple($("buscar").value.trim());
    const visibles = TIENDA.filter((p) => (categoria === "Todos" || p.categoria === categoria)
      && simple(`${p.nombre} ${p.categoria} ${p.detalle || ""} ${(p.colores || []).join(" ")}`).includes(texto));
    $("lista").innerHTML = [...new Set(visibles.map((p) => p.categoria))].map((c) => {
      const suyos = visibles.filter((p) => p.categoria === c);
      return `
    <section class="rubro">
      <h2><span>${esc(c)}</span><svg class="corazon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35C6 24 3 17 5 11c3-8 12-7 15 1 3-8 12-9 15-1 2 6-1 13-15 24z"/></svg></h2>
      <ul class="lista">${suyos.map(tarjeta).join("")}</ul>
    </section>`;
    }).join("");
    $("aviso").textContent = visibles.length ? "" : "No encontramos productos con esa búsqueda. Probá con otra palabra o categoría.";
  }

  // Los productos van apareciendo a medida que se baja por la página.
  function aparecerAlBajar() {
    if (!("IntersectionObserver" in window) || !MOVER) return;
    const ver = new IntersectionObserver((entradas) => {
      entradas.filter((e) => e.isIntersecting).forEach((e, i) => {
        ver.unobserve(e.target);
        e.target.style.transitionDelay = `${i * 90}ms`;
        e.target.classList.remove("oculto");
        setTimeout(() => { e.target.style.transitionDelay = ""; }, 900 + i * 90);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const x of document.querySelectorAll("#productos > .encabezado, #categorias, .rubro h2, .rubro li, .pasos li")) {
      if (x.getBoundingClientRect().top < innerHeight) continue;
      x.classList.add("oculto");
      ver.observe(x);
    }
  }

  function mostrarPedido() {
    // Una línea por producto y color, en el orden de la tienda.
    const lineas = TIENDA.flatMap((p) => ["", ...(p.colores || [])]
      .map((color) => ({ p, color, clave: `${p.id}|${color}`, n: pedido[`${p.id}|${color}`] })).filter((l) => l.n));
    const descuento = TIENDA.reduce((s, p) => s + ahorro(p), 0);
    const total = lineas.reduce((s, l) => s + l.n * l.p.precio, 0) - descuento;
    $("cantidad").textContent = lineas.reduce((s, l) => s + l.n, 0);
    $("abrir-carrito").hidden = !lineas.length; // el botón aparece con el primer producto
    const faltan = lineas.some((l) => !l.p.precio);
    const textoTotal = !faltan ? pesos(total) : total ? `${pesos(total)} + a consultar` : "A consultar";
    $("total").textContent = textoTotal;
    $("ahorro").textContent = "− " + pesos(descuento);
    $("descuento").hidden = !descuento;
    $("pie-carrito").hidden = !lineas.length;
    $("ajuste-stock").hidden = !ajustado;
    $("items").innerHTML = lineas.map(({ p, color, clave, n }) => {
      const nombre = esc(p.nombre + (color ? ` ${color}` : ""));
      return `
      <li>
        <div class="imagen">${imagen(p)}</div>
        <div><h3>${esc(p.nombre)}</h3>
          ${p.colores ? `<p class="color-item">${color ? punto(color) + esc(color) : "Color a coordinar"}</p>` : ""}
          <p>${valor(p, n)}</p></div>
        <div class="contador">
          <button type="button" data-clave="${esc(clave)}" data-suma="-1" aria-label="Quitar uno de ${nombre}">−</button>
          <span>${n}</span>
          <button type="button" data-clave="${esc(clave)}" data-suma="1" aria-label="Sumar uno de ${nombre}"${sePuede(p, color) ? "" : " disabled"}>+</button>
        </div>
      </li>`;
    }).join("") || `<li class="vacio">Todavía no agregaste productos.</li>`;
    const detalle = lineas.map(({ p, color, n }) =>
      `• ${n} x ${p.nombre}${p.colores ? ` (${color || "color a coordinar"})` : ""}: ${valor(p, n).toLowerCase()}`).join("\n");
    $("enviar").href = linkWhatsApp(`Hola, Lila's. Quiero hacer este pedido:\n${detalle}\n`
      + (descuento ? `Descuento por promo: -${pesos(descuento)}\n` : "") + `\nTotal: ${textoTotal}`);
  }

  function cambiar(clave, suma) {
    const [id, color] = clave.split("|"), p = TIENDA.find((x) => x.id == id);
    if (suma > 0 && !sePuede(p, color)) return;
    ajustado = false;
    pedido[clave] = (pedido[clave] || 0) + suma;
    if (pedido[clave] <= 0) delete pedido[clave];
    try { localStorage.setItem("lilas-pedido", JSON.stringify(pedido)); } catch {}
    mostrarPedido();
    refrescar(p);
  }

  function refrescar(p) {
    const id = p.id;
    for (const x of document.querySelectorAll(`[data-estado="${id}"]`)) x.innerHTML = estado(p);
    for (const caja of document.querySelectorAll(`[data-comprar="${id}"]`)) {
      const foco = caja.contains(document.activeElement) && document.activeElement.dataset;
      caja.innerHTML = controles(p);
      if (foco) (caja.querySelector("restar" in foco ? "[data-restar]" : "[data-agregar]:not(:disabled)") || caja.querySelector("button:not(:disabled)"))?.focus({ preventScroll: true });
    }
  }

  // Una mariposa lleva el producto hasta "Pedido".
  function volar(boton) {
    if (!MOVER) return;
    const a = boton.getBoundingClientRect(), z = $("cantidad").getBoundingClientRect(), m = new Image();
    m.src = "fotos/logo-mariposa-grande.png"; m.alt = ""; m.className = "mensajera";
    ($("ficha").open ? $("ficha") : document.body).append(m);
    const x = a.left + a.width / 2 - 28, y = a.top - 30, dx = z.left - 18 - x, dy = z.top - 16 - y;
    m.style.left = `${x}px`; m.style.top = `${y}px`;
    m.animate([
      { transform: "scale(.3) rotate(0deg)", opacity: 0 },
      { transform: "translate(-24px, -40px) scale(1) rotate(-14deg)", opacity: 1, offset: .2 },
      { transform: `translate(${dx * .45 - 50}px, ${dy * .5}px) scaleX(.55) rotate(16deg)`, offset: .5 },
      { transform: `translate(${dx * .8}px, ${dy * .8 - 24}px) scale(.8) rotate(-8deg)`, offset: .78 },
      { transform: `translate(${dx}px, ${dy}px) scale(.25) rotate(0deg)`, opacity: .2 },
    ], { duration: 1000, easing: "ease-in-out" }).finished.finally(() => {
      m.remove();
      $("cantidad").animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    });
  }

  function elegirColor(b) {
    const id = b.closest("[data-producto]").dataset.producto;
    elegido[id] = elegido[id] === b.dataset.color ? "" : b.dataset.color;
    for (const caja of document.querySelectorAll(`[data-producto="${id}"]`)) {
      for (const x of caja.querySelectorAll("[data-color]")) x.setAttribute("aria-pressed", x.dataset.color === elegido[id]);
      caja.querySelector(".colores span").textContent = elegido[id] || "elegí uno";
    }
    refrescar(TIENDA.find((p) => p.id == id));
  }

  $("categorias").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    categoria = b.dataset.categoria;
    for (const x of $("categorias").children) x.setAttribute("aria-pressed", x === b);
    mostrarProductos();
  });
  $("buscar").addEventListener("input", mostrarProductos);
  const enFoto = (tira) => Math.round(tira.scrollLeft / tira.clientWidth);
  // Los mismos botones funcionan en la lista y en la ficha.
  function tocar(e) {
    const caja = e.target.closest("[data-producto]");
    if (!caja) return;
    const id = caja.dataset.producto, b = e.target.closest("button"), tira = caja.querySelector(".tira");
    if (b?.dataset.agregar) { $("abrir-carrito").hidden = false; volar(b); cambiar(`${id}|${elegido[id] || ""}`, 1); }
    else if (b?.dataset.restar) {
      // Resta del color marcado; si de ese no hay, del último que se agregó.
      const marcado = `${id}|${elegido[id] || ""}`;
      cambiar(pedido[marcado] ? marcado : Object.keys(pedido).filter((k) => k.split("|")[0] === id).pop(), -1);
    }
    else if (b?.dataset.color) elegirColor(b);
    else if (b?.dataset.paso) tira.scrollBy({ left: b.dataset.paso * tira.clientWidth, behavior: MOVER ? "smooth" : "auto" });
    else if (b && "cerrar" in b.dataset) $("ficha").close();
    else if (!$("ficha").open && (b || tira.contains(e.target))) abrirFicha(id, enFoto(tira));
  }
  $("lista").addEventListener("click", tocar);
  $("ficha").addEventListener("click", (e) => { if (e.target === $("ficha")) $("ficha").close(); else tocar(e); });
  document.addEventListener("scroll", (e) => {
    const tira = e.target;
    if (!tira.classList?.contains("tira")) return;
    const i = enFoto(tira), caja = tira.parentElement;
    caja.querySelectorAll(".puntos i").forEach((x, n) => x.classList.toggle("activo", n === i));
    const [atras, adelante] = caja.querySelectorAll(".paso");
    if (atras) { atras.hidden = !i; adelante.hidden = i === tira.children.length - 1; }
  }, { capture: true, passive: true });
  $("items").addEventListener("click", (e) => {
    const b = e.target.closest("[data-suma]");
    if (!b) return;
    const { clave, suma } = b.dataset;
    cambiar(clave, Number(suma));
    // La lista se vuelve a dibujar: devolvemos el foco al mismo botón.
    (document.querySelector(`#items [data-clave="${clave}"][data-suma="${suma}"]:not(:disabled)`) || $("cerrar-carrito")).focus();
  });
  $("abrir-carrito").addEventListener("click", () => $("carrito").showModal());
  $("cerrar-carrito").addEventListener("click", () => $("carrito").close());
  $("carrito").addEventListener("click", (e) => { if (e.target === $("carrito")) $("carrito").close(); });
  // La dirección se carga en el administrador; si está vacía, no se muestra.
  if (DIRECCION) {
    const d = document.querySelector(".direccion");
    d.querySelector("span").textContent = DIRECCION;
    d.querySelector("a").href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(DIRECCION)}`;
    d.hidden = false;
  }
  $("consultar").href = linkWhatsApp("Hola, Lila's. Quería consultar por un producto:");

  mostrarCategorias();
  mostrarProductos();
  mostrarPedido();
  aparecerAlBajar();
}
