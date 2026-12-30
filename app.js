{
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const pesos = (n) => "$ " + n.toLocaleString("es-AR");
  const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

  const TIENDA = PRODUCTOS.filter((p) => !p.oculto); // sin los que el administrador ocultó
  let categoria = "Todos";
  const elegido = {}; // color marcado en cada tarjeta: { idProducto: "Azul" }
  let pedido = {}; // { "idProducto|Color": cantidad }
  try {
    const guardado = JSON.parse(localStorage.getItem("lilas-pedido")) || {};
    for (const clave in guardado) {
      const [id, color] = clave.split("|");
      const p = TIENDA.find((x) => x.id == id);
      if (p && guardado[clave] > 0 && (!color || p.colores?.includes(color))) pedido[`${id}|${color || ""}`] = guardado[clave];
    }
  } catch {}

  const imagen = (p) => `<img src="fotos/${esc(p.fotos[0])}" alt="" loading="lazy">`;
  // Fotos que se deslizan con el dedo, con flechas para el mouse.
  const galeria = (p) => `<div class="imagen galeria">
          <div class="tira">${p.fotos.map((f, i) => `<img src="fotos/${esc(f)}" alt="${esc(p.nombre)}, foto ${i + 1}" loading="lazy" draggable="false">`).join("")}</div>
          ${p.fotos.length > 1 ? `<button class="paso" type="button" data-paso="-1" aria-label="Foto anterior" hidden><svg viewBox="0 0 12 20"><path d="M10 2 2 10l8 8"/></svg></button>
          <button class="paso" type="button" data-paso="1" aria-label="Foto siguiente"><svg viewBox="0 0 12 20"><path d="m2 2 8 8-8 8"/></svg></button>
          <div class="puntos" aria-hidden="true">${p.fotos.map((_, i) => `<i${i ? "" : ' class="activo"'}></i>`).join("")}</div>` : ""}
        </div>`;
  const punto = (c) => `<i style="background:${esc(COLORES[c] || "#ccc")}"></i>`;

  // Unidades pedidas de un producto, sumando todos sus colores.
  const unidades = (id) => Object.keys(pedido).reduce((s, k) => s + (k.split("|")[0] == id ? pedido[k] : 0), 0);
  // La promo se aplica cada vez que se completa, aunque sean colores distintos.
  const ahorro = (p) => p.promo ? Math.floor(unidades(p.id) / p.promo.cantidad) * (p.promo.cantidad * p.precio - p.promo.precio) : 0;
  const textoAgregar = (id) => unidades(id) ? `Agregar otro (${unidades(id)})` : "Agregar";

  function mostrarCategorias() {
    const todas = ["Todos", ...new Set(TIENDA.map((p) => p.categoria))];
    $("categorias").innerHTML = todas.map((c) =>
      `<button type="button" data-categoria="${esc(c)}" aria-pressed="${c === categoria}">${esc(c)}</button>`).join("");
  }

  const colores = (p) => !p.colores ? "" : `<div class="colores" role="group" aria-label="Color de ${esc(p.nombre)}">
          <p>Color: <span>${esc(elegido[p.id] || "elegí uno")}</span></p>
          ${p.colores.map((c) => `<button type="button" data-color="${esc(c)}" aria-pressed="${elegido[p.id] === c}" aria-label="${esc(c)}" title="${esc(c)}">${punto(c)}</button>`).join("")}
        </div>`;
  const compra = (p) => `<p class="detalle">${esc(p.detalle || "")}</p>
        ${colores(p)}
        <p class="precio">${pesos(p.precio)}${p.promo ? ` <span>${p.promo.cantidad} por ${pesos(p.promo.precio)}</span>` : ""}</p>
        <button class="boton claro" type="button" data-agregar="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${textoAgregar(p.id)}</button>`;
  const tarjeta = (p) => `
      <li data-producto="${p.id}">
        ${galeria(p)}
        <h3><button class="abrir" type="button" data-abrir>${esc(p.nombre)}</button></h3>
        ${compra(p)}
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
      <h2>${esc(c)}</h2>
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
    $("total").textContent = pesos(total);
    $("ahorro").textContent = "− " + pesos(descuento);
    $("descuento").hidden = !descuento;
    $("pie-carrito").hidden = !lineas.length;
    $("items").innerHTML = lineas.map(({ p, color, clave, n }) => {
      const nombre = esc(p.nombre + (color ? ` ${color}` : ""));
      return `
      <li>
        <div class="imagen">${imagen(p)}</div>
        <div><h3>${esc(p.nombre)}</h3>
          ${p.colores ? `<p class="color-item">${color ? punto(color) + esc(color) : "Color a coordinar"}</p>` : ""}
          <p>${pesos(p.precio * n)}</p></div>
        <div class="contador">
          <button type="button" data-clave="${esc(clave)}" data-suma="-1" aria-label="Quitar uno de ${nombre}">−</button>
          <span>${n}</span>
          <button type="button" data-clave="${esc(clave)}" data-suma="1" aria-label="Sumar uno de ${nombre}">+</button>
        </div>
      </li>`;
    }).join("") || `<li class="vacio">Todavía no agregaste productos.</li>`;
    const detalle = lineas.map(({ p, color, n }) =>
      `• ${n} x ${p.nombre}${p.colores ? ` (${color || "color a coordinar"})` : ""}: ${pesos(p.precio * n)}`).join("\n");
    $("enviar").href = linkWhatsApp(`Hola, Lila's. Quiero hacer este pedido:\n${detalle}\n`
      + (descuento ? `Descuento por promo: -${pesos(descuento)}\n` : "") + `\nTotal: ${pesos(total)}`);
  }

  function cambiar(clave, suma) {
    pedido[clave] = (pedido[clave] || 0) + suma;
    if (pedido[clave] <= 0) delete pedido[clave];
    try { localStorage.setItem("lilas-pedido", JSON.stringify(pedido)); } catch {}
    mostrarPedido();
    const id = clave.split("|")[0];
    for (const boton of document.querySelectorAll(`[data-agregar="${id}"]`)) boton.textContent = textoAgregar(id);
  }

  function elegirColor(b) {
    const id = b.closest("[data-producto]").dataset.producto;
    elegido[id] = elegido[id] === b.dataset.color ? "" : b.dataset.color;
    for (const caja of document.querySelectorAll(`[data-producto="${id}"]`)) {
      for (const x of caja.querySelectorAll("[data-color]")) x.setAttribute("aria-pressed", x.dataset.color === elegido[id]);
      caja.querySelector(".colores span").textContent = elegido[id] || "elegí uno";
    }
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
    if (b?.dataset.agregar) cambiar(`${id}|${elegido[id] || ""}`, 1);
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
    (document.querySelector(`#items [data-clave="${clave}"][data-suma="${suma}"]`) || $("cerrar-carrito")).focus();
  });
  $("abrir-carrito").addEventListener("click", () => $("carrito").showModal());
  $("cerrar-carrito").addEventListener("click", () => $("carrito").close());
  $("carrito").addEventListener("click", (e) => { if (e.target === $("carrito")) $("carrito").close(); });
  $("consultar").href = linkWhatsApp("Hola, Lila's. Quería consultar por un producto:");

  mostrarCategorias();
  mostrarProductos();
  mostrarPedido();
  aparecerAlBajar();
}
