// Entrada: aparece "Lila's", la mariposa vuela alrededor, se posa en el logo y se abre la página.
// Un clic, una tecla o la rueda del mouse la saltean.
{
  const raiz = document.documentElement;
  const logo = document.getElementById("logo");
  const pieza = (c) => logo.querySelector(c);
  const VUELO = 3000, SALIDA = 3500, TOTAL = 4300; // milisegundos

  async function entrar() {
    await Promise.race([
      Promise.allSettled([...logo.querySelectorAll("img")].map((i) => i.decode())),
      new Promise((r) => setTimeout(r, 2000)),
    ]);
    if (!raiz.classList.contains("intro")) return;

    // El logo empieza en el centro de la pantalla y termina en su lugar de siempre.
    const r = logo.getBoundingClientRect();
    const ancho = r.width, W = innerWidth, H = innerHeight;
    const escala = Math.min(W * .78 / ancho, H * .68 / r.height, 1.1);
    const centro = `translate(${W / 2 - r.left - ancho / 2}px, ${H / 2 - r.top - r.height / 2}px)`;

    // Vuelo: vueltas alrededor del logo que se cierran sobre el punto donde se posa.
    const v = pieza(".logo-vuelo");
    const posada = { x: v.offsetLeft + v.offsetWidth * .56 - ancho / 2, y: v.offsetTop + v.offsetHeight * .54 - r.height / 2 };
    const rx = Math.min(ancho * .6, (W / 2 - 30) / escala), ry = Math.min(ancho * .46, (H / 2 - 40) / escala);
    const cuadros = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const a = Math.PI * (.9 + 3.35 * t);
      const lejos = 1 + 1.1 * Math.max(0, 1 - t / .18) ** 2; // entra desde afuera
      const k = Math.max(0, (t - .68) / .32), cerca = k * k * (3 - 2 * k); // se va posando
      const x = Math.cos(a) * rx * lejos, y = Math.sin(a) * ry * lejos + Math.sin(t * 34) * ancho * .018;
      const tam = 1.05 + .3 * Math.sin(a); // más grande adelante, más chica atrás
      cuadros.push({
        transform: `translate(${(x + (posada.x - x) * cerca) - posada.x}px, ${(y + (posada.y - y) * cerca) - posada.y}px)`
          + ` rotate(${-Math.sin(a) * 24 * (1 - cerca)}deg) scale(${tam + (1 - tam) * cerca})`,
      });
    }

    // Aleteo: se angosta sobre el eje del cuerpo, que en el dibujo está inclinado 15 grados.
    const ala = (s) => ({ transform: `rotate(-15deg) scaleX(${s}) rotate(15deg)` });

    const fin = { fill: "both", easing: "ease-out" };
    const animaciones = [
      logo.animate([
        { transform: `${centro} scale(${escala * .85})`, opacity: 0, easing: "ease-out" },
        { transform: `${centro} scale(${escala})`, opacity: 1, offset: 500 / TOTAL },
        { transform: `${centro} scale(${escala})`, opacity: 1, offset: SALIDA / TOTAL, easing: "cubic-bezier(.6,0,.2,1)" },
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
      ], { duration: TOTAL, fill: "both" }),
      pieza(".logo-nombre").animate([{ clipPath: "inset(-5% 100% -5% 0)" }, { clipPath: "inset(-5% -5% -5% 0)" }],
        { duration: 1300, delay: 350, fill: "both", easing: "cubic-bezier(.45,.05,.4,1)" }),
      pieza(".logo-vuelo").animate(cuadros, { duration: VUELO - 250, delay: 250, fill: "both", easing: "linear" }),
      pieza(".logo-mariposa").animate([ala(1), ala(.3), ala(1)], { duration: 260, iterations: (VUELO - 220) / 260 | 0, easing: "ease-in-out" }),
      pieza(".logo-mariposa").animate([ala(1), ala(.55), ala(1)], { duration: 500, delay: VUELO, easing: "ease-in-out" }),
      logo.parentElement.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: TOTAL - SALIDA, delay: SALIDA, ...fin, pseudoElement: "::before" }),
      pieza(".logo-rubro").animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
        { duration: 700, delay: 1500, ...fin }),
      document.querySelector(".bajar").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: SALIDA + 400, ...fin }),
      // Corazones y estrellas: brotan de a uno mientras vuela la mariposa.
      ...[...document.querySelectorAll(".adornos svg")].map((x, i) =>
        x.animate([{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.25)", offset: .7 }, { opacity: 1, transform: "scale(1)" }],
          { duration: 600, delay: 900 + i * 170, ...fin })),
    ];
    raiz.classList.add("intro-lista");

    const saltear = () => animaciones.forEach((x) => x.finish());
    const gestos = ["pointerdown", "keydown", "wheel", "touchmove"];
    gestos.forEach((g) => addEventListener(g, saltear, { passive: true }));
    await Promise.allSettled(animaciones.map((x) => x.finished));
    gestos.forEach((g) => removeEventListener(g, saltear));
    raiz.classList.remove("intro", "intro-lista");
    animaciones.forEach((x) => x.cancel());
  }

  // Encabezado sin logo mientras se ve la portada.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([x]) => raiz.classList.toggle("en-portada", x.isIntersecting), { rootMargin: "-64px 0px 0px" }).observe(logo);
  }

  // Al bajar, el logo se achica y se desvanece hacia el encabezado.
  if (MOVER) {
    addEventListener("scroll", () => {
      if (raiz.classList.contains("intro")) return;
      const t = Math.min(1, scrollY / (innerHeight * .7));
      logo.style.transform = t ? `translateY(${t * innerHeight * .16}px) scale(${1 - t * .45})` : "";
      logo.style.opacity = 1 - t;
    }, { passive: true });
  }

  if (raiz.classList.contains("intro")) {
    // Si el navegador recuerda que estaba más abajo en la página, no hay entrada.
    if (scrollY > 80) raiz.classList.remove("intro");
    else entrar().catch(() => raiz.classList.remove("intro"));
  }
}
