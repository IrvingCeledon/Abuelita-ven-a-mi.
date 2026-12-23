import type { RefObject } from "react";
import * as THREE from "three";

/** El escritorio está lejos del museo, detrás de la cámara: nunca se ven los dos a la vez. */
export const ESCRITORIO = 100;

/**
 * El guion. Los números son avance del scroll: 0 es arriba, 1 es el final.
 * Para que algo dure más o pase antes, se cambia aquí.
 */
export const GUION = {
  rodear: [0.06, 0.44],
  /** El mensaje empieza a escribirse aquí, y se borra si se sube más allá de `borrar`. */
  borrar: 0.2,
  escribir: 0.32,
  /** Para quien baja rápido: aquí se escribe lo que falte. */
  completar: [0.52, 0.61],
  acercarse: [0.52, 0.74],
  /** La pantalla se llena de color. */
  llenarse: [0.62, 0.73],
  /** Interferencia: sube al tocar el vidrio y se limpia ya adentro. */
  entraVidrio: [0.58, 0.74],
  /** El salto del cuarto al museo. No se nota: las dos pantallas son del mismo color. */
  corte: 0.74,
  saleVidrio: [0.75, 0.85],
  /** El primer animal vuela desde el fondo hasta su lugar. */
  llegaAnimal: [0.74, 0.92],
  /** El color se encoge y queda como círculo de luz. */
  cerrarCirculo: [0.84, 0.96],
} as const;

export type Viaje = {
  /** Avance del scroll, ya suavizado. Es -1 hasta el primer cuadro. */
  p: number;
  sinMovimiento: boolean;
};
export type ConViaje = { viaje: RefObject<Viaje> };

/** Convierte un pedazo del scroll en un valor de 0 a 1, con arranque y final suaves. */
export const tramo = (p: number, [inicio, fin]: readonly [number, number]) =>
  THREE.MathUtils.smoothstep(p, inicio, fin);

/** Por dónde pasa la cámara y hacia dónde mira en cada punto. Medido desde el escritorio. */
const PARADAS: { camara: [number, number, number]; mira: [number, number, number] }[] = [
  { camara: [1.4, 3.3, -8.2], mira: [2, 2.75, 1.2] }, // de frente
  { camara: [6.2, 3.5, -4.6], mira: [0.4, 2.6, 1.1] },
  { camara: [7, 3.9, 2.2], mira: [0, 2.5, 0.9] }, // de lado
  { camara: [3.7, 3.9, 4.6], mira: [0, 2.5, 0.3] }, // sobre el hombro
  { camara: [1.5, 3.05, 2.2], mira: [0, 2.48, 0.3] },
  { camara: [0, 2.53, 0.62], mira: [0, 2.47, 0.3] }, // pegada al vidrio
];
const HOMBRO = 3 / (PARADAS.length - 1);

const curva = (puntos: [number, number, number][]) =>
  new THREE.CatmullRomCurve3(puntos.map((punto) => new THREE.Vector3(...punto)));
const CAMINO = curva(PARADAS.map(({ camara }) => camara));
const MIRADA = curva(PARADAS.map(({ mira }) => mira));

const punto = new THREE.Vector3();

export function moverCamara(camara: THREE.Camera, p: number) {
  const [inicio, fin] = GUION.acercarse;
  // Acelera hasta el vidrio en vez de frenar: así se siente que lo cruza.
  const cerca = THREE.MathUtils.clamp((p - inicio) / (fin - inicio), 0, 1) ** 1.7;
  const t = tramo(p, GUION.rodear) * HOMBRO + cerca * (1 - HOMBRO);
  CAMINO.getPoint(t, camara.position);
  MIRADA.getPoint(t, punto);
  camara.position.z += ESCRITORIO;
  punto.z += ESCRITORIO;
  camara.lookAt(punto);
}
