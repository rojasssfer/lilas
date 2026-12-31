// Versión de prueba del administrador: reemplaza al servidor. Los cambios quedan en la pantalla y se pierden al recargar.
{
  let datos = {
    productos: PRODUCTOS.map((p) => ({ ...p, fotos: p.fotos.map((f) => `../fotos/${f}`) })),
    colores: COLORES, direccion: DIRECCION, version: "prueba", red: "",
  };
  const pedirDeVerdad = window.fetch.bind(window);
  window.fetch = async (ruta, opciones = {}) => {
    if (!ruta.startsWith("/api/")) return pedirDeVerdad(ruta, opciones); // las fotos
    const { body } = opciones;
    if (ruta.startsWith("/api/foto")) return Response.json({ archivo: URL.createObjectURL(body) });
    if (body) datos = { ...datos, ...JSON.parse(body) };
    return Response.json(datos);
  };
}
