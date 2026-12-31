{
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const pesos = (n) => "$ " + n.toLocaleString("es-AR");
  const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // "12.500", "$12500" y "12.500,00" son 12500. Vacío es 0.
  const numero = (t) => Number(t.replace(/,\d{0,2}\s*$/, "").replace(/\D/g, ""));
  const conPuntos = (n) => n ? n.toLocaleString("es-AR", { useGrouping: "always" }) : "";
  const LADO = 1200;

  let datos = { productos: [], colores: {}, version: "" };
  let ficha = null; // producto que se está editando: { id, fotos: [{ archivo | blob, url, fuente }], colores: Set }
  let tocado = false;

  async function pedir(ruta, cuerpo) {
    let r;
    try {
      r = await fetch(ruta, cuerpo ? { method: "POST", body: cuerpo, headers: { "X-Lilas": "1" } } : {});
    } catch {
      throw new Error("El administrador se cerró. Volvé a abrir «Abrir administrador» y guardá de nuevo: lo que escribiste sigue acá.");
    }
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "No se pudo guardar.");
    return j;
  }

  async function guardarTodo(productos, colores = datos.colores) {
    datos = await pedir("/api/datos", JSON.stringify({ productos, colores, version: datos.version }));
    mostrarLista();
  }

  let reloj;
  function avisar(texto, deshacer) {
    const m = $("mensaje"), b = m.querySelector("button");
    m.querySelector("span").textContent = texto;
    b.hidden = !deshacer;
    b.onclick = async () => { m.hidden = true; try { await deshacer(); } catch (e) { avisar(e.message); } };
    m.hidden = false;
    clearTimeout(reloj);
    reloj = setTimeout(() => { m.hidden = true; }, deshacer ? 12000 : 5000);
  }

  function preguntar(texto, detalle, si) {
    $("pregunta-texto").textContent = texto;
    $("pregunta-detalle").textContent = detalle;
    $("pregunta-si").textContent = si;
    $("pregunta").returnValue = "";
    $("pregunta").showModal();
    return new Promise((r) => $("pregunta").addEventListener("close", () => r($("pregunta").returnValue === "si"), { once: true }));
  }
  $("pregunta-si").onclick = () => $("pregunta").close("si");
  $("pregunta-no").onclick = () => $("pregunta").close("");

  // ---------- Lista ----------
  const secciones = () => [...new Set(datos.productos.map((p) => p.categoria))];

  const sinStock = (p) => {
    const faltan = Object.keys(p.stock || {}).filter((c) => !p.stock[c]);
    return !faltan.length ? "" : faltan.length === (p.colores?.length || 1) ? "Sin stock" : `Sin stock: ${esc(faltan.join(", "))}`;
  };

  function mostrarLista() {
    const texto = simple($("buscar").value.trim());
    $("cuantos").textContent = datos.productos.length;
    $("celular").innerHTML = datos.red ? `Para ver la tienda en tu celular, con el mismo Wi-Fi: <b>${esc(datos.red)}</b>` : "";
    $("lista").innerHTML = secciones().map((c) => {
      const todos = datos.productos.filter((p) => p.categoria === c);
      const vistos = todos.filter((p) => simple(`${p.nombre} ${c}`).includes(texto));
      return vistos.length ? `<section class="grupo"><h2>${esc(c)}</h2><ul>${vistos.map((p) => `
        <li class="${p.oculto ? "pausado" : ""}">
          <img src="${esc(p.fotos[0])}" alt="" loading="lazy">
          <div class="datos"><h3>${esc(p.nombre)}</h3>
            <p><b>${p.precio ? pesos(p.precio) : "Sin precio"}</b>${p.promo ? `, ${p.promo.cantidad} por ${pesos(p.promo.precio)}` : ""}, ${p.fotos.length} ${p.fotos.length > 1 ? "fotos" : "foto"}${p.colores ? `, ${p.colores.length} ${p.colores.length > 1 ? "colores" : "color"}` : ""}</p>
            ${sinStock(p) ? `<p class="aviso">${sinStock(p)}</p>` : ""}
            ${p.oculto ? `<p class="aviso">No se muestra en la tienda</p>` : ""}</div>
          <div class="orden"${texto ? " hidden" : ""}>
            <button type="button" data-mover="-1" data-id="${p.id}" aria-label="Subir ${esc(p.nombre)}" title="Subir"${p === todos[0] ? " disabled" : ""}>↑</button>
            <button type="button" data-mover="1" data-id="${p.id}" aria-label="Bajar ${esc(p.nombre)}" title="Bajar"${p === todos.at(-1) ? " disabled" : ""}>↓</button>
          </div>
          <button class="boton claro" type="button" data-editar="${p.id}" aria-label="Editar ${esc(p.nombre)}">Editar</button>
        </li>`).join("")}</ul></section>` : "";
    }).join("") || `<p class="ayuda">${datos.productos.length ? "No hay productos con esa búsqueda." : "Todavía no hay productos. Tocá «Nuevo producto» para cargar el primero."}</p>`;
  }

  function mostrarDireccion() {
    $("direccion").value = datos.direccion;
    $("estado-direccion").textContent = datos.direccion
      ? "Se ve en la tienda, con un enlace al mapa. Para sacarla, borrala y guardá."
      : "Todavía no se ve en la tienda. Puede ser completa o solo el barrio y la ciudad.";
  }
  $("local").addEventListener("submit", async (e) => {
    e.preventDefault();
    const boton = e.submitter || $("local").querySelector("button");
    boton.disabled = true;
    try {
      datos = await pedir("/api/datos", JSON.stringify({ ...datos, direccion: $("direccion").value }));
      mostrarDireccion();
      avisar(datos.direccion ? "Dirección guardada." : "La tienda ya no muestra la dirección.");
    } catch (x) { avisar(x.message); }
    boton.disabled = false;
  });

  let moviendo = false;
  async function mover(id, paso) {
    if (moviendo) return;
    moviendo = true;
    const lista = [...datos.productos], i = lista.findIndex((p) => p.id === id);
    let j = i + paso;
    while (lista[j] && lista[j].categoria !== lista[i].categoria) j += paso;
    try {
      if (lista[j]) {
        [lista[i], lista[j]] = [lista[j], lista[i]];
        await guardarTodo(lista);
        (document.querySelector(`[data-id="${id}"][data-mover="${paso}"]:not(:disabled)`) || document.querySelector(`[data-editar="${id}"]`))?.focus();
      }
    } catch (e) { avisar(e.message); }
    moviendo = false;
  }

  $("lista").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.editar) abrir(datos.productos.find((p) => p.id == b.dataset.editar));
    if (b?.dataset.mover) mover(Number(b.dataset.id), Number(b.dataset.mover));
  });
  $("buscar").addEventListener("input", mostrarLista);
  $("nuevo").addEventListener("click", () => abrir());

  // ---------- Editor ----------
  function abrir(p) {
    ficha = {
      id: p?.id, colores: new Set(p?.colores), nuevos: {}, stock: { ...p?.stock },
      fotos: (p?.fotos || []).map((f) => ({ archivo: f, url: `${f}` })),
    };
    $("titulo-editor").textContent = p ? p.nombre : "Nuevo producto";
    $("nombre").value = p?.nombre || "";
    $("categoria").value = p?.categoria || "";
    $("precio").value = conPuntos(p?.precio);
    $("detalle").value = p?.detalle || "";
    $("promo-cantidad").value = p?.promo?.cantidad || "";
    $("promo-precio").value = conPuntos(p?.promo?.precio);
    $("visible").checked = !p?.oculto;
    $("color-nombre").value = "";
    $("borrar").hidden = !p;
    $("secciones").innerHTML = secciones().map((c) => `<option value="${esc(c)}">`).join("");
    limpiarErrores();
    mostrarFotos();
    mostrarColores();
    $("vista-lista").hidden = true;
    $("vista-editor").hidden = false;
    scrollTo(0, 0);
    $("titulo-editor").focus();
    tocado = false;
  }

  function cerrar() {
    ficha?.fotos.forEach((f) => f.blob && URL.revokeObjectURL(f.url));
    const id = ficha?.id;
    ficha = null;
    tocado = false;
    $("vista-editor").hidden = true;
    $("vista-lista").hidden = false;
    const boton = document.querySelector(`[data-editar="${id}"]`);
    if (boton) { boton.scrollIntoView({ block: "center" }); boton.focus({ preventScroll: true }); } else scrollTo(0, 0);
  }

  $("cancelar").addEventListener("click", async () => {
    if (!tocado || await preguntar("¿Salir sin guardar?", "Se pierden los cambios que hiciste en este producto.", "Salir sin guardar")) cerrar();
  });
  $("editor").addEventListener("input", (e) => { tocado = true; e.target.classList.remove("mal"); });
  addEventListener("beforeunload", (e) => { if (tocado) e.preventDefault(); });
  for (const id of ["precio", "promo-precio"]) $(id).addEventListener("blur", () => { $(id).value = conPuntos(numero($(id).value)); });

  function mostrarColores() {
    const todos = { ...datos.colores, ...ficha.nuevos };
    $("colores").innerHTML = Object.keys(todos).sort((a, b) => a.localeCompare(b, "es")).map((c) =>
      `<button type="button" data-color="${esc(c)}" aria-pressed="${ficha.colores.has(c)}"><i style="background:${esc(todos[c])}"></i>${esc(c)}</button>`).join("");
    mostrarStock();
  }
  // Un casillero por color elegido, o uno solo si el producto no tiene colores.
  const conStock = () => ficha.colores.size ? [...ficha.colores] : [""];
  function mostrarStock() {
    const todos = { ...datos.colores, ...ficha.nuevos };
    $("stock").innerHTML = conStock().map((c) =>
      `<label><span>${c ? `<i style="background:${esc(todos[c])}"></i>${esc(c)}` : "Unidades"}</span><input data-stock="${esc(c)}" inputmode="numeric" maxlength="5" placeholder="Sin límite" value="${ficha.stock[c] ?? ""}"></label>`).join("");
  }
  $("stock").addEventListener("input", (e) => {
    const t = e.target.value = e.target.value.replace(/\D/g, "");
    if (t) ficha.stock[e.target.dataset.stock] = Number(t); else delete ficha.stock[e.target.dataset.stock];
  });
  $("colores").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const c = b.dataset.color;
    ficha.colores.has(c) ? ficha.colores.delete(c) : ficha.colores.add(c);
    b.setAttribute("aria-pressed", ficha.colores.has(c));
    tocado = true;
    mostrarStock();
  });
  function agregarColor() {
    const escrito = $("color-nombre").value.replace(/\|/g, "").trim();
    if (!escrito) { $("color-nombre").classList.add("mal"); return $("color-nombre").focus(); }
    const nombre = escrito[0].toUpperCase() + escrito.slice(1);
    const ya = Object.keys({ ...datos.colores, ...ficha.nuevos }).find((c) => simple(c) === simple(nombre));
    if (!ya) ficha.nuevos[nombre] = $("color-tono").value;
    ficha.colores.add(ya || nombre);
    $("color-nombre").value = "";
    tocado = true;
    mostrarColores();
  }
  $("color-agregar").addEventListener("click", agregarColor);
  $("color-nombre").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); agregarColor(); } });

  // ---------- Fotos ----------
  function mostrarFotos() {
    $("fotos").innerHTML = ficha.fotos.map((f, i) => `
      <div class="foto"><img src="${esc(f.url)}" alt="Foto ${i + 1}">${i ? "" : "<span>Principal</span>"}
        <div>${i ? `<button type="button" data-foto="${i}" data-accion="principal">Hacer principal</button>` : ""}
          <button type="button" data-foto="${i}" data-accion="ajustar">Ajustar</button>
          <button type="button" data-foto="${i}" data-accion="quitar">Quitar</button></div>
      </div>`).join("") + (ficha.fotos.length < 12 ? `<button id="soltar" class="soltar" type="button">Agregar fotos<small>Tocá para elegirlas o arrastralas acá</small></button>` : "");
  }

  // Dibuja la foto en el cuadrado. zoom 0 = se ve entera; 100 = muy cerca. x e y corren el centro.
  function dibujar(lienzo, fuente, { zoom, x, y }) {
    const w = fuente.width, h = fuente.height;
    const entera = Math.min(LADO / w, LADO / h), cerca = Math.max(LADO / w, LADO / h) * 3;
    const s = entera * (cerca / entera) ** (zoom / 100);
    const tope = (n) => Math.max(0, (n * s - LADO) / 2);
    x = Math.max(-tope(w), Math.min(tope(w), x));
    y = Math.max(-tope(h), Math.min(tope(h), y));
    const c = lienzo.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.fillStyle = "#dccae0";
    c.fillRect(0, 0, LADO, LADO);
    c.drawImage(fuente, (LADO - w * s) / 2 + x, (LADO - h * s) / 2 + y, w * s, h * s);
    return { zoom, x, y };
  }
  // Zoom con el que la foto llena justo el cuadrado.
  function llenar({ width: w, height: h }) {
    const entera = Math.min(LADO / w, LADO / h), justa = Math.max(LADO / w, LADO / h);
    return 100 * Math.log(justa / entera) / Math.log(justa * 3 / entera);
  }
  const aBlob = (lienzo) => new Promise((r, mal) => lienzo.toBlob((b) => b ? r(b) : mal(new Error("No se pudo preparar la foto.")), "image/jpeg", .9));

  async function agregarFotos(archivos) {
    const fallaron = [], destino = ficha;
    const lista = [...archivos].filter((a) => a.type.startsWith("image/") || /\.hei[cf]$/i.test(a.name));
    for (const a of lista) {
      if (destino.fotos.length >= 12) { avisar("Se pueden cargar hasta 12 fotos por producto."); break; }
      try {
        const fuente = await createImageBitmap(a);
        const lienzo = Object.assign(document.createElement("canvas"), { width: LADO, height: LADO });
        const marco = dibujar(lienzo, fuente, { zoom: llenar(fuente), x: 0, y: 0 });
        const blob = await aBlob(lienzo);
        destino.fotos.push({ blob, url: URL.createObjectURL(blob), fuente, marco });
      } catch { fallaron.push(a.name); }
    }
    if (ficha !== destino) return;
    tocado = true;
    limpiarErrores();
    mostrarFotos();
    if (fallaron.length) error(`No pude abrir ${fallaron.join(", ")}. Si la foto es de un iPhone (HEIC), pasala a JPG y probá de nuevo.`);
  }

  $("fotos").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "soltar") return $("archivos").click();
    const i = Number(b.dataset.foto), f = ficha.fotos[i];
    if (b.dataset.accion === "ajustar") return ajustar(f);
    ficha.fotos.splice(i, 1);
    if (b.dataset.accion === "principal") ficha.fotos.unshift(f);
    tocado = true;
    mostrarFotos();
    $("soltar")?.focus({ preventScroll: true });
  });
  $("archivos").addEventListener("change", () => { agregarFotos($("archivos").files).finally(() => { $("archivos").value = ""; }); });
  // Las fotos se pueden soltar en cualquier parte del editor.
  addEventListener("dragover", (e) => { e.preventDefault(); $("soltar")?.classList.add("encima"); });
  addEventListener("dragleave", () => $("soltar")?.classList.remove("encima"));
  addEventListener("drop", (e) => { e.preventDefault(); $("soltar")?.classList.remove("encima"); if (ficha && !document.querySelector("dialog[open]")) agregarFotos(e.dataTransfer.files); });

  let ajuste = null;
  async function ajustar(f) {
    try {
      f.fuente ||= await createImageBitmap(await (await fetch(f.url)).blob());
    } catch { return error("No pude abrir esa foto."); }
    ajuste = { f, marco: f.marco || { zoom: llenar(f.fuente), x: 0, y: 0 } };
    ajuste.marco = dibujar($("lienzo"), f.fuente, ajuste.marco);
    $("zoom").value = ajuste.marco.zoom;
    $("ajuste").showModal();
  }
  $("zoom").addEventListener("input", () => { ajuste.marco = dibujar($("lienzo"), ajuste.f.fuente, { ...ajuste.marco, zoom: Number($("zoom").value) }); });
  $("lienzo").addEventListener("pointerdown", (e) => $("lienzo").setPointerCapture(e.pointerId));
  $("lienzo").addEventListener("pointermove", (e) => {
    if (!$("lienzo").hasPointerCapture(e.pointerId)) return;
    const k = LADO / $("lienzo").clientWidth, m = ajuste.marco;
    ajuste.marco = dibujar($("lienzo"), ajuste.f.fuente, { zoom: m.zoom, x: m.x + e.movementX * k, y: m.y + e.movementY * k });
  });
  $("ajuste-cancelar").addEventListener("click", () => $("ajuste").close());
  $("ajuste-listo").addEventListener("click", async () => {
    const { f, marco } = ajuste;
    const blob = await aBlob($("lienzo"));
    if (f.blob) URL.revokeObjectURL(f.url);
    Object.assign(f, { blob, marco, url: URL.createObjectURL(blob), archivo: undefined });
    tocado = true;
    $("ajuste").close();
    mostrarFotos();
  });

  // ---------- Guardar y borrar ----------
  function limpiarErrores() {
    $("error").textContent = "";
    document.querySelectorAll(".mal").forEach((x) => x.classList.remove("mal"));
  }
  function error(texto, campo) {
    $("error").textContent = texto;
    if (campo) { $(campo).classList.add("mal"); $(campo).focus(); }
  }

  $("editor").addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores();
    const p = {
      nombre: $("nombre").value.trim(), categoria: $("categoria").value.trim(), precio: numero($("precio").value),
      detalle: $("detalle").value.trim().replace(/\s+/g, " "), colores: [...ficha.colores], oculto: !$("visible").checked,
      stock: Object.fromEntries(conStock().filter((c) => c in ficha.stock).map((c) => [c, ficha.stock[c]])),
    };
    const promo = { cantidad: numero($("promo-cantidad").value), precio: numero($("promo-precio").value) };
    if (!ficha.fotos.length) { error("Agregá al menos una foto."); return $("soltar").focus(); }
    if (!p.nombre) return error("Escribí el nombre del producto.", "nombre");
    if (!p.categoria) return error("Elegí la sección donde va.", "categoria");
    if (promo.cantidad || promo.precio) {
      if (!p.precio) return error("Para poner una promo, primero escribí el precio.", "precio");
      if (promo.cantidad < 2) return error("En la promo, la cantidad tiene que ser 2 o más.", "promo-cantidad");
      if (!promo.precio || promo.precio >= promo.cantidad * p.precio) return error(`El precio de la promo tiene que ser menor a ${pesos(promo.cantidad * p.precio)}, que es lo que saldrían por separado.`, "promo-precio");
      p.promo = promo;
    }
    // "baño" y "Baño" son la misma sección.
    p.categoria = secciones().find((c) => simple(c) === simple(p.categoria)) || p.categoria;

    const boton = $("guardar");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      for (const f of ficha.fotos) {
        if (!f.archivo) f.archivo = (await pedir(`/api/foto?nombre=${encodeURIComponent(simple(p.nombre))}`, f.blob)).archivo;
      }
      p.fotos = ficha.fotos.map((f) => f.archivo);
      const lista = [...datos.productos], i = lista.findIndex((x) => x.id === ficha.id);
      p.id = i >= 0 ? ficha.id : Math.max(1000, ...lista.map((x) => x.id)) + 1;
      if (i >= 0 && lista[i].categoria === p.categoria) lista[i] = p;
      else {
        if (i >= 0) lista.splice(i, 1);
        const ultimo = lista.findLastIndex((x) => x.categoria === p.categoria);
        lista.splice(ultimo < 0 ? lista.length : ultimo + 1, 0, p);
      }
      // Solo se guardan los colores nuevos que quedaron elegidos.
      const nuevos = Object.fromEntries(Object.entries(ficha.nuevos).filter(([c]) => ficha.colores.has(c)));
      await guardarTodo(lista, { ...datos.colores, ...nuevos });
      ficha.id = p.id;
      cerrar();
      avisar(p.oculto ? `${p.nombre} está guardado, sin mostrarse en la tienda.` : `${p.nombre} se vería así en la tienda real.`);
    } catch (e) { error(e.message); }
    boton.disabled = false;
    boton.textContent = "Guardar";
  });

  $("borrar").addEventListener("click", async () => {
    const p = datos.productos.find((x) => x.id === ficha.id);
    if (!await preguntar(`¿Borrar ${p.nombre}?`, "Deja de aparecer en la tienda. Si es por falta de stock, podés destildar «Mostrar en la tienda» y conservarlo.", "Borrar")) return;
    const antes = datos.productos;
    try {
      await guardarTodo(antes.filter((x) => x.id !== p.id));
      cerrar();
      avisar(`Se borró ${p.nombre}.`, async () => {
        const lista = [...datos.productos];
        lista.splice(antes.indexOf(p), 0, p);
        await guardarTodo(lista);
      });
    } catch (e) { error(e.message); }
  });

  pedir("/api/datos").then((d) => { datos = d; mostrarLista(); mostrarDireccion(); }, (e) => { $("lista").innerHTML = `<p class="aviso">${esc(e.message)}</p>`; });
}
