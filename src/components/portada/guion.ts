import type { RefObject } from "react";

/**
 * Cuando se cruza el vidrio. Es el número principal: al moverlo, se mueve lo que pasa cerca.
 *
 * ! Máximo 0.78, para que quepa lo que sigue.
 */
const CRUCE = 0.74;
/** Cuando la cámara deja el hombro y se lanza hacia la pantalla. */
const DESPEGUE = 0.52;

/**
 * El guion de la portada: en qué momento del scroll pasa cada cosa.
 * 0 es arriba de todo, 1 es el final. Los pares son [empieza, termina].
 *
 * Cada pieza pregunta por su parte con {@link tramo}.
 */
export const GUION = {
  // 1. De frente al estafador
  /** Hasta aquí se ve el título. */
  quitarTitulo: 0.05,
  /** La cámara lo rodea hasta quedar sobre su hombro. */
  rodear: [0.06, 0.44],

  // 2. Leer la pantalla
  /** Si se sube más arriba de aquí, el mensaje se borra. */
  borrarMensaje: 0.2,
  /** Empieza a escribirse, a su propio ritmo. */
  escribirMensaje: 0.32,
  /** Para quien baja rápido: aquí se escribe lo que falte. */
  completarMensaje: [DESPEGUE, CRUCE - 0.13],

  // 3. Cruzar el vidrio
  acercarse: [DESPEGUE, CRUCE],
  /** Interferencia: sube al tocar el vidrio y se limpia ya adentro. */
  entraVidrio: [CRUCE - 0.16, CRUCE],
  saleVidrio: [CRUCE + 0.01, CRUCE + 0.11],
  /** El brillo diagonal que recorre el vidrio. */
  reflejo: [CRUCE - 0.1, CRUCE + 0.1],
  /**
   * La pantalla se llena de color.
   *
   * ! Tiene que terminar antes del cruce, o se nota el salto.
   */
  llenarPantalla: [CRUCE - 0.12, CRUCE - 0.01],
  /** La cámara salta del cuarto al museo. */
  cruce: CRUCE,

  // 4. Llegar al carrusel
  /** El primer animal vuela desde el fondo hasta su lugar. */
  llegaAnimal: [CRUCE, CRUCE + 0.18],
  /** El color se encoge y queda como círculo de luz. */
  cerrarCirculo: [CRUCE + 0.1, CRUCE + 0.22],
  /** Ya se puede usar el carrusel. */
  carruselListo: CRUCE + 0.21,
} as const;

/**
 * Con movimiento reducido no hay viaje: el scroll cambia entre tres fotos fijas del guion.
 * 0 es de frente, 0.48 sobre el hombro y 1 el carrusel.
 */
export function enFotos(avance: number) {
  if (avance < 0.3) return 0;
  if (avance < 0.7) return 0.48;
  return 1;
}

/** Qué tanto va un pedazo del guion: 0 antes, 1 después, y en medio sube suave. */
export function tramo(avance: number, [empieza, termina]: readonly [number, number]) {
  const x = Math.min(1, Math.max(0, (avance - empieza) / (termina - empieza)));
  return x * x * (3 - 2 * x);
}

/** Lo que leen en cada cuadro las piezas 3D de la portada. */
export type Viaje = {
  /** En qué parte del guion vamos, ya suavizado. Es -1 hasta el primer cuadro. */
  avance: number;
  sinMovimiento: boolean;
  /** True while an animal detail or trap is open, keeping the scene pinned in the museum. */
  bloqueado: boolean;
};
export type ConViaje = { viaje: RefObject<Viaje> };
