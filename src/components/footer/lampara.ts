import type { Medidas, Punto } from "./movimiento";

/** La lámpara que lleva el visitante. `prendida` va de 0, apagada, a 1. */
export type Lampara = Punto & { prendida: number };

/**
 * El radio de la luz. 1 es la vuelta que da la serpiente alrededor del cursor.
 *
 * ! Con menos de 1.4, la serpiente se enrosca afuera de la luz y no se ve su color.
 */
const TAMANO = 1.6;
/** Hasta qué parte del círculo hay luz suficiente para leer letras negras. */
const ORILLA = 0.92;
/** Qué tan rápido alcanza la lámpara al cursor, y qué tan rápido prende. */
const RAPIDEZ = { seguir: 6, prender: 4 };

/** El radio de la luz, en pixeles. Al prender crece desde cero. */
export const radioDe = ({ prendida }: Lampara, { orbita }: Medidas) => orbita * TAMANO * prendida;

/** Acerca la lámpara a `meta` y la prende o la apaga poco a poco. Se llama en cada cuadro. */
export function moverLampara(lampara: Lampara, meta: Punto, prender: boolean, delta: number) {
  const seguir = 1 - Math.exp(-RAPIDEZ.seguir * delta);
  lampara.x += (meta.x - lampara.x) * seguir;
  lampara.y += (meta.y - lampara.y) * seguir;
  lampara.prendida +=
    (Number(prender) - lampara.prendida) * (1 - Math.exp(-RAPIDEZ.prender * delta));
}

/**
 * Los recortes de las letras, para CSS: `conLuz` es el círculo y `sinLuz` es todo lo demás.
 *
 * ? `sinLuz` dibuja un rectángulo y el círculo. Con `evenodd`, el círculo queda como un agujero.
 */
export function recortesDe(lampara: Lampara, medidas: Medidas) {
  const radio = radioDe(lampara, medidas) * ORILLA;
  const [x, y, r, d] = [lampara.x - radio, lampara.y, radio, radio * 2].map((n) => n.toFixed(1));
  const circulo = `M${x} ${y}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0Z`;
  const todo = `M0 0H${medidas.ancho}V${medidas.alto}H0Z`;
  return { conLuz: `path("${circulo}")`, sinLuz: `path(evenodd, "${todo}${circulo}")` };
}
