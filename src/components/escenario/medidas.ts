import * as THREE from "three";

/** Medidas del cuarto. Las comparten la luz, el piso y los animales. */
export const NEGRO = new THREE.Color("#0F0C0A");
/** Distancia de la cámara al animal del centro. */
export const CAMARA = 19.8;
/** Altura del piso. */
export const PISO = -2.9;
/** Círculo de luz en la pared. Su `z` es la distancia a la que está la pared. */
export const DISCO = { radio: 4.9, y: 0.1, z: -7 };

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
