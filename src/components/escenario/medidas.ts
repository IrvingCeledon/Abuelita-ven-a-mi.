import * as THREE from "three";

/** Medidas del cuarto. Las comparten la luz, el piso y los animales. */
export const NEGRO = new THREE.Color("#0F0C0A");
/** Distancia de la cámara al animal del centro. */
export const CAMARA = 19.8;
/** Qué tan abierta es la vista de la cámara, en grados. */
export const VISTA = 28;
/** Altura del piso. */
export const PISO = -2.9;
/** Círculo de luz en la pared. Su `z` es la distancia a la que está la pared. */
export const DISCO = { radio: 4.9, y: 0.1, z: -7 };

/** Cuánto cabe en pantalla a la altura de los animales. No depende de dónde ande la cámara. */
export function vistaDe(size: { width: number; height: number }) {
  const height = 2 * CAMARA * Math.tan(THREE.MathUtils.degToRad(VISTA / 2));
  return { height, width: (height * size.width) / Math.max(1, size.height) };
}

/** Se acerca poco a poco a `meta`. Sin movimiento, llega de inmediato. */
export function suavizar(
  actual: number,
  meta: number,
  rapidez: number,
  delta: number,
  sinMovimiento: boolean,
) {
  return sinMovimiento ? meta : THREE.MathUtils.damp(actual, meta, rapidez, delta);
}
