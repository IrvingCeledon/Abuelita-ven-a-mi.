import { ANIMALES } from "@/datos/animales";
import { radioDe, type Lampara } from "./lampara";
import type { Medidas, Punto, Serpiente } from "./movimiento";

const VERDE = ANIMALES.find(({ id }) => id === "serpiente")!.color;
const LENGUA = ANIMALES.find(({ id }) => id === "arana")!.color;
const NEGRO = "#0f0c0a";
const CREMA = "#fbf3e6";
/** El contorno: separa a la serpiente del piso y de ella misma cuando se cruza. */
const CONTORNO = "rgb(15 12 10 / 0.45)";

/** Cada cuántos pasitos hay un anillo del cuerpo. */
const PASOS_POR_ANILLO = 5;
/** Qué tanto se oscurece la serpiente fuera de la luz: 0 nada, 1 no se ve. */
const PENUMBRA = 0.82;
/** Qué tan oscura es su sombra en el piso, y qué tanto se aleja de la lámpara. */
const SOMBRA = { fuerza: 0.13, lejos: 1.1 };

/** La cabeza vista desde arriba, mitad de un lado: [hacia adelante, hacia el lado]. */
const CABEZA: [number, number][] = [
  [-0.7, 0.6],
  [0.1, 1.18],
  [0.95, 1.02],
  [1.75, 0.52],
  [1.95, 0.2],
];

/** Un corte del cuerpo: su centro, hacia dónde está su lado izquierdo y su ancho. */
type Anillo = Punto & { ladoX: number; ladoY: number; ancho: number };

/** Separa "#56b679" en sus tres números: rojo, verde y azul. */
const partes = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Un tono del verde: 0 es negro, 1 el color normal y 2 crema. */
function tono(fuerza: number, opacidad = 1) {
  const otro = partes(fuerza < 1 ? NEGRO : CREMA);
  const cuanto = Math.abs(fuerza - 1);
  const mezcla = partes(VERDE).map((c, i) => Math.round(c + (otro[i] - c) * cuanto));
  return `rgb(${mezcla.join(" ")} / ${opacidad})`;
}

/**
 * Los tonos ya hechos, del más oscuro al más claro.
 *
 * ! El más oscuro es 0.76: con menos, las letras negras encima ya no se leen bien.
 */
const TONOS = Array.from({ length: 12 }, (_, i) => tono(0.76 + i * 0.056));
/** El color de una cara según cuánta luz le da: -1 en sombra, 1 de frente a la luz. */
const segunLuz = (luz: number) =>
  TONOS[Math.min(11, Math.max(0, Math.round((luz * 0.5 + 0.5) * 11)))];

/** Cuánto mira a la lámpara el lado izquierdo de un anillo: de -1, le da la espalda, a 1. */
function haciaLampara(a: Anillo, lampara: Punto) {
  const x = lampara.x - a.x;
  const y = lampara.y - a.y;
  return (a.ladoX * x + a.ladoY * y) / (Math.hypot(x, y) || 1);
}

/** Qué tan ancho es el cuerpo de 0, el cuello, a 1, la punta de la cola. */
function perfil(t: number) {
  const cuello = 0.66 + 0.34 * Math.min(1, t / 0.22);
  const cola = Math.min(1, (1 - t) / 0.55) ** 0.8;
  return Math.max(0.03, cuello * cola);
}

/** Corta el camino en anillos, de la cabeza a la cola. */
function cortar({ camino, resto }: Serpiente, { paso, largo, grosor }: Medidas) {
  const anillos: Anillo[] = [];
  const falta = 1 - resto / paso;
  const en = (i: number): Punto => {
    const a = camino[Math.min(i, camino.length - 1)];
    const b = camino[Math.min(i + 1, camino.length - 1)];
    return { x: a.x + (b.x - a.x) * falta, y: a.y + (b.y - a.y) * falta };
  };
  for (let i = 0; i < largo; i += PASOS_POR_ANILLO) {
    const aqui = en(i);
    const antes = en(Math.max(0, i - 2));
    const luego = en(i + 2);
    const mide = Math.hypot(antes.x - luego.x, antes.y - luego.y) || 1;
    anillos.push({
      ...aqui,
      ladoX: (antes.y - luego.y) / mide,
      ladoY: -(antes.x - luego.x) / mide,
      ancho: grosor * perfil(i / largo),
    });
  }
  return anillos;
}

/** Un punto del anillo: 0 es el centro, 1 la orilla izquierda y -1 la derecha. */
const orilla = (a: Anillo, k: number): Punto => ({
  x: a.x + a.ladoX * a.ancho * k,
  y: a.y + a.ladoY * a.ancho * k,
});

/** Pinta una cara plana. El borde del mismo color tapa las rayitas entre una cara y otra. */
function cara(pincel: CanvasRenderingContext2D, color: string, puntos: Punto[]) {
  pincel.fillStyle = pincel.strokeStyle = color;
  pincel.lineWidth = 1.5;
  pincel.beginPath();
  for (const { x, y } of puntos) pincel.lineTo(x, y);
  pincel.closePath();
  pincel.fill();
  pincel.stroke();
}

/** Una raya entre dos o más puntos. */
function raya(pincel: CanvasRenderingContext2D, color: string, ancho: number, ...puntos: Punto[]) {
  pincel.strokeStyle = color;
  pincel.lineWidth = ancho;
  pincel.beginPath();
  for (const { x, y } of puntos) pincel.lineTo(x, y);
  pincel.stroke();
}

/**
 * El cuerpo, de la cola a la cabeza, para que lo de adelante quede encima.
 */
function pintarCuerpo(
  pincel: CanvasRenderingContext2D,
  anillos: Anillo[],
  grosor: number,
  lampara: Punto,
) {
  pincel.lineCap = "butt";
  for (let i = anillos.length - 2; i >= 0; i--) {
    const a = anillos[i];
    const b = anillos[i + 1];
    const luz = haciaLampara(a, lampara);
    const cambio = i % 2 ? 0.14 : -0.14;
    for (const lado of [1, -1]) {
      raya(pincel, CONTORNO, grosor * 0.1, orilla(a, lado * 1.07), orilla(b, lado * 1.07));
      const [a1, a2, b1, b2] = [
        orilla(a, lado),
        orilla(a, lado * 0.5),
        orilla(b, lado),
        orilla(b, lado * 0.5),
      ];
      cara(pincel, segunLuz(luz * lado * 0.85 + cambio), [a1, a2, b1]);
      cara(pincel, segunLuz(luz * lado * 0.85 - cambio), [a2, b2, b1]);
      const abre = i % 4 < 2 ? i % 2 : 1 - (i % 2);
      const [k1, k2] = [0.5 * abre, 0.5 * (1 - abre)];
      cara(pincel, segunLuz(luz * lado * 0.3 + 0.35), [a2, b2, orilla(b, 0), orilla(a, 0)]);
      cara(pincel, TONOS[0], [
        orilla(a, 0),
        orilla(a, lado * k1),
        orilla(b, lado * k2),
        orilla(b, 0),
      ]);
    }
  }
}

/** Convierte medidas de la cabeza (adelante, lado) a un punto de la pantalla. */
function desdeCabeza(cuello: Anillo, grosor: number) {
  return (adelante: number, lado: number): Punto => ({
    x: cuello.x + (-cuello.ladoY * adelante + cuello.ladoX * lado) * grosor,
    y: cuello.y + (cuello.ladoX * adelante + cuello.ladoY * lado) * grosor,
  });
}

/** La cabeza: cuatro caras por lado, los ojos y la lengua. `lengua` va de 0 a 1. */
function pintarCabeza(
  pincel: CanvasRenderingContext2D,
  cuello: Anillo,
  grosor: number,
  lampara: Punto,
  lengua: number,
) {
  const en = desdeCabeza(cuello, grosor);
  pincel.lineCap = "round";
  if (lengua > 0.02) {
    const punta = 1.9 + lengua * 0.75;
    raya(pincel, LENGUA, grosor * 0.12, en(1.8, 0), en(punta, 0));
    raya(
      pincel,
      LENGUA,
      grosor * 0.1,
      en(punta + 0.35 * lengua, 0.24 * lengua),
      en(punta, 0),
      en(punta + 0.35 * lengua, -0.24 * lengua),
    );
  }
  const luz = haciaLampara(cuello, lampara);
  for (const lado of [1, -1]) {
    for (let i = 0; i < CABEZA.length - 1; i++) {
      const [f1, l1] = CABEZA[i];
      const [f2, l2] = CABEZA[i + 1];
      raya(pincel, CONTORNO, grosor * 0.2, en(f1, l1 * lado), en(f2, l2 * lado));
    }
  }
  for (const lado of [1, -1]) {
    for (let i = 0; i < CABEZA.length - 1; i++) {
      const [f1, l1] = CABEZA[i];
      const [f2, l2] = CABEZA[i + 1];
      const fuera = segunLuz(luz * lado * 0.8 + (i % 2 ? 0.2 : -0.1));
      const dentro = segunLuz(luz * lado * 0.35 + 0.45 - i * 0.12);
      cara(pincel, fuera, [
        en(f1, l1 * lado),
        en(f2, l2 * lado),
        en(f2, l2 * lado * 0.45),
        en(f1, l1 * lado * 0.45),
      ]);
      cara(pincel, dentro, [
        en(f1, l1 * lado * 0.45),
        en(f2, l2 * lado * 0.45),
        en(f2, 0),
        en(f1, 0),
      ]);
    }
    const ojo = (f: number, l: number) => en(f, l * lado);
    cara(pincel, CREMA, [ojo(0.62, 0.62), ojo(0.92, 0.94), ojo(1.28, 0.74), ojo(1.02, 0.52)]);
    cara(pincel, NEGRO, [ojo(0.92, 0.66), ojo(0.98, 0.86), ojo(1.14, 0.76), ojo(1.06, 0.6)]);
  }
}

/** La orilla de la serpiente como texto SVG. La usa {@link pintarSombra}. */
function contorno(anillos: Anillo[], grosor: number) {
  const en = desdeCabeza(anillos[0], grosor);
  const texto = (puntos: Punto[]) =>
    `M${puntos.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  const alReves = [...anillos].reverse();
  const cuerpo = [...alReves.map((a) => orilla(a, 1)), ...anillos.map((a) => orilla(a, -1))];
  const cabeza = [
    ...CABEZA.map(([f, l]) => en(f, l)),
    ...[...CABEZA].reverse().map(([f, l]) => en(f, -l)),
  ];
  return texto(cuerpo) + texto(cabeza);
}

/** Pinta un círculo que se desvanece. `colores` va del centro, 0, a la orilla, 1. */
function circulo(
  pincel: CanvasRenderingContext2D,
  { x, y }: Punto,
  radio: number,
  colores: [number, string][],
) {
  if (radio < 1) return;
  const degradado = pincel.createRadialGradient(x, y, 0, x, y, radio);
  for (const [donde, color] of colores) degradado.addColorStop(donde, color);
  pincel.fillStyle = degradado;
  pincel.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

/**
 * Oscurece la serpiente fuera de la luz, sin tocar el piso.
 *
 * ? `source-atop` solo pinta donde ya hay serpiente. Después de su orilla, un degradado sigue
 * ? con el último color: por eso basta un rectángulo del tamaño del footer.
 */
function oscurecer(pincel: CanvasRenderingContext2D, lampara: Lampara, medidas: Medidas) {
  const { x, y } = lampara;
  const radio = Math.max(1, radioDe(lampara, medidas));
  const negro = partes(NEGRO).join(" ");
  const degradado = pincel.createRadialGradient(x, y, radio * 0.82, x, y, radio * 1.03);
  degradado.addColorStop(0, `rgb(${negro} / 0)`);
  degradado.addColorStop(1, `rgb(${negro} / ${PENUMBRA})`);
  pincel.globalCompositeOperation = "source-atop";
  pincel.fillStyle = degradado;
  pincel.fillRect(0, 0, medidas.ancho, medidas.alto);
}

/** La sombra: la misma forma, un poco más grande vista desde la lámpara, con orilla suave. */
function pintarSombra(
  pincel: CanvasRenderingContext2D,
  forma: Path2D,
  { x, y }: Punto,
  grosor: number,
) {
  pincel.save();
  pincel.translate(x, y + grosor * 0.35);
  pincel.scale(SOMBRA.lejos, SOMBRA.lejos);
  pincel.translate(-x, -y);
  pincel.fillStyle = pincel.strokeStyle = `rgb(${partes(NEGRO).join(" ")} / ${SOMBRA.fuerza})`;
  pincel.fill(forma);
  pincel.lineWidth = grosor * 0.16;
  pincel.fill(forma);
  pincel.stroke(forma);
  pincel.restore();
}

/** La luz en el piso: el círculo, con los tonos del carrusel, y lo que se riega alrededor. */
function pintarPiso(pincel: CanvasRenderingContext2D, lampara: Lampara, medidas: Medidas) {
  const radio = radioDe(lampara, medidas);
  circulo(pincel, lampara, radio, [
    [0, tono(1.1)],
    [0.82, tono(0.78)],
    [1, tono(0.7, 0)],
  ]);
  circulo(pincel, lampara, radio * 2.4, [
    [0, tono(1, 0.2)],
    [0.42, tono(1, 0.1)],
    [1, tono(1, 0)],
  ]);
}

/**
 * Dibuja la escena completa: la serpiente, su sombra y la luz del piso.
 *
 * ? Va de adelante hacia atrás. `destination-over` pinta detrás de lo que ya está, y así la
 * ? penumbra oscurece solo a la serpiente.
 */
export function dibujar(
  pincel: CanvasRenderingContext2D,
  serpiente: Serpiente,
  medidas: Medidas,
  lampara: Lampara,
  lengua: number,
) {
  const { ancho, alto, grosor } = medidas;
  const anillos = cortar(serpiente, medidas);
  pincel.globalCompositeOperation = "source-over";
  pincel.clearRect(0, 0, ancho, alto);
  pincel.lineJoin = "round";
  pintarCuerpo(pincel, anillos, grosor, lampara);
  pintarCabeza(pincel, anillos[0], grosor, lampara, lengua);
  oscurecer(pincel, lampara, medidas);
  pincel.globalCompositeOperation = "destination-over";
  pintarSombra(pincel, new Path2D(contorno(anillos, grosor)), lampara, grosor);
  pintarPiso(pincel, lampara, medidas);
}
