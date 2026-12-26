import * as THREE from "three";

/** Duraciones en segundos de cada tramo animado de la secuencia inicial. */
export const TIEMPOS_INTRO = {
  /** Estática larga y gradual sobre el animal + despeje suave hacia la abuelita. */
  estatica: 2.65,
  /** Pausa breve en estado Safe con la abuelita sonriendo antes de la primera alerta. */
  calma: 0.85,
  /** Pausa breve tras la alerta para mostrar su sorpresa antes de la leyenda "Press any key...". */
  esperaLeyendaAlerta: 0.65,
  /** Giro de la cámara desde frente a la abuelita hasta detrás de su hombro. */
  viajeHombro: 1.2,
  /** Zoom desde detrás del hombro hacia el celular (dejando visibles ambas manos). */
  viajeZoom: 0.9,
} as const;

/** Tramos internos dentro de `estaticaAvance` (0 a 1). */
export const GUION_ESTATICA = {
  sube: [0.0, 0.72] as const,
  cambioEscena: 0.72,
  baja: [0.72, 1.0] as const,
  reflejo: [0.56, 1.0] as const,
} as const;

/** Qué tanto avanza un tramo (0 antes, 1 después, suave en medio). */
export function tramoTrampa(avance: number, [empieza, termina]: readonly [number, number]): number {
  const x = Math.min(1, Math.max(0, (avance - empieza) / (termina - empieza)));
  return x * x * (3 - 2 * x);
}

type Punto = [x: number, y: number, z: number];

/**
 * Tramo 1 (`camaraAvance` de 0 a 1):
 * - 0.0: De frente a la abuelita (rostro original feliz -> sorprendido y celular proporcional).
 * - 1.0: Detrás del hombro derecho con vista limpia del celular en sus manos.
 */
const PARADAS_HOMBRO: { camara: Punto; mira: Punto }[] = [
  { camara: [0.16, 0.28, -3.55], mira: [0.0, 0.24, -0.25] },
  { camara: [1.45, 0.36, -2.25], mira: [0.0, 0.26, -0.35] },
  { camara: [2.25, 0.42, -0.35], mira: [-0.02, 0.1, -0.68] },
  { camara: [1.55, 0.42, 1.05], mira: [-0.04, 0.04, -0.92] },
];

/**
 * Tramo 2 (`camaraAvance` de 1 a 2):
 * - 1.0: Detrás del hombro derecho (pausa esperando tecla/clic).
 * - 2.0: Zoom hacia el celular pasando el hombro (la pantalla ocupa ~64 % de alto y se ven las manos).
 */
const PARADAS_ZOOM: { camara: Punto; mira: Punto }[] = [
  { camara: [1.55, 0.42, 1.05], mira: [-0.04, 0.04, -0.92] },
  { camara: [0.92, 0.14, 0.48], mira: [0.08, -0.12, -0.92] },
  { camara: [0.32, -0.14, 0.02], mira: [0.17, -0.22, -0.92] },
];

const curva = (puntos: Punto[]) =>
  new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));

const CAMINO_HOMBRO = curva(PARADAS_HOMBRO.map(({ camara }) => camara));
const MIRADA_HOMBRO = curva(PARADAS_HOMBRO.map(({ mira }) => mira));
const CAMINO_ZOOM = curva(PARADAS_ZOOM.map(({ camara }) => camara));
const MIRADA_ZOOM = curva(PARADAS_ZOOM.map(({ mira }) => mira));
const objetivo = new THREE.Vector3();

/** Posiciona la cámara según `camaraAvance` (0 = frente, 1 = detrás del hombro, 2 = zoom al celular). */
export function moverCamaraTrampa(camara: THREE.Camera, camaraAvance: number) {
  const c = THREE.MathUtils.clamp(camaraAvance, 0, 2);
  if (c <= 1) {
    const t = c * c * (3 - 2 * c);
    CAMINO_HOMBRO.getPoint(t, camara.position);
    MIRADA_HOMBRO.getPoint(t, objetivo);
  } else {
    const u = c - 1;
    const t = u * u * (3 - 2 * u);
    CAMINO_ZOOM.getPoint(t, camara.position);
    MIRADA_ZOOM.getPoint(t, objetivo);
  }
  camara.lookAt(objetivo);
}
