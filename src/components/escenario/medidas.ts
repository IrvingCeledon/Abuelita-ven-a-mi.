import * as THREE from "three";

/**
 * En qué orden corre cada `useFrame`: del número menor al mayor. Los que no dicen nada van en 0.
 *
 * ! No los cambies de orden: cada uno necesita lo que calculó el anterior.
 */
export const ORDEN = { portada: -2, carrusel: -1, dibujar: 1 };

/**
 * El negro del cuarto.
 *
 * ! Es el mismo `--negro` de `globals.css`: si cambias uno, cambia el otro.
 */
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

/**
 * Acerca un número poco a poco a `meta`. Se llama en cada cuadro.
 *
 * - `rapidez`: más alto, llega antes.
 * - `delta`: segundos desde el cuadro anterior. Hace que vaya igual en compus lentas y rápidas.
 * - `sinMovimiento`: con `true`, llega de inmediato.
 */
export function suavizar(
  actual: number,
  meta: number,
  rapidez: number,
  delta: number,
  sinMovimiento: boolean,
) {
  return sinMovimiento ? meta : THREE.MathUtils.damp(actual, meta, rapidez, delta);
}
