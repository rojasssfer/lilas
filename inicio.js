// Las animaciones se apagan para quien pidió menos movimiento en su dispositivo.
// En la copia local (abierta desde la computadora) se ven siempre, para poder revisarlas.
const LOCAL = location.protocol === "file:" || location.hostname === "127.0.0.1";
const MOVER = LOCAL || !matchMedia("(prefers-reduced-motion: reduce)").matches;
if (MOVER) document.documentElement.classList.add("mover");
// Entrada animada: se saltea si se llega con un enlace a una sección puntual.
if (MOVER && (!location.hash || location.hash === "#inicio")) {
  document.documentElement.classList.add("intro");
  setTimeout(() => document.documentElement.classList.remove("intro"), 8000); // por si algo falla
}
