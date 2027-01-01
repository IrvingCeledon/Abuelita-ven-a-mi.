import * as THREE from "three";
import type { AnimalId } from "@/datos/animales";

/** Duraciones en segundos de cada tramo animado de la secuencia inicial. */
export const TIEMPOS_INTRO = {
  /** Estática larga y gradual sobre el animal + despeje suave hacia el escenario. */
  estatica: 2.65,
  /** Pausa breve en estado Safe antes de la primera alerta / corazones. */
  calma: 0.85,
  /** Pausa breve tras la alerta para mostrar la reacción antes de la leyenda "Press any key...". */
  esperaLeyendaAlerta: 0.65,
  /** Giro/acercamiento de la cámara hacia la segunda vista (hombro en avispa, zoom a la persona en serpiente). */
  viajeHombro: 1.25,
  /** Zoom final hacia el celular para iniciar el chat interactivo. */
  viajeZoom: 0.95,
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
type ParadaCamara = { camara: Punto; mira: Punto };

/* ---------- Recorrido de La Avispa (Abuelita) ---------- */

const PARADAS_HOMBRO_AVISPA: ParadaCamara[] = [
  { camara: [0.16, 0.28, -3.55], mira: [0.0, 0.24, -0.25] },
  { camara: [1.45, 0.36, -2.25], mira: [0.0, 0.26, -0.35] },
  { camara: [2.25, 0.42, -0.35], mira: [-0.02, 0.1, -0.68] },
  { camara: [1.55, 0.42, 1.05], mira: [-0.04, 0.04, -0.92] },
];

const PARADAS_ZOOM_AVISPA: ParadaCamara[] = [
  { camara: [1.55, 0.42, 1.05], mira: [-0.04, 0.04, -0.92] },
  { camara: [0.92, 0.14, 0.48], mira: [0.08, -0.12, -0.92] },
  { camara: [0.32, -0.14, 0.02], mira: [0.17, -0.22, -0.92] },
];

/* ---------- Recorrido de La Serpiente (Cafetería) ---------- */

/**
 * Tramo 1 (`camaraAvance` de 0 a 1):
 * - 0.0: Plano amplio de la barra en la cafetería (corazones y notificación encima de la persona).
 * - 1.0: Zoom hacia ella en la barra sosteniendo su celular, acompañado de la descripción de su situación.
 */
const PARADAS_HOMBRO_SERPIENTE: ParadaCamara[] = [
  { camara: [3.55, 1.55, 2.55], mira: [-0.15, 0.52, -0.45] },
  { camara: [3.15, 1.18, 0.25], mira: [0.0, 0.42, -0.42] },
  { camara: [2.35, 0.88, -1.45], mira: [0.04, 0.36, -0.38] },
  { camara: [1.55, 0.72, -2.55], mira: [0.06, 0.32, -0.36] },
];

/**
 * Tramo 2 (`camaraAvance` de 1 a 2):
 * - 1.0: Zoom en la persona en la barra.
 * - 2.0: Cambio de escena al teléfono en su mano (encuadrado a la izquierda dejando libre el panel derecho).
 */
const PARADAS_ZOOM_SERPIENTE: ParadaCamara[] = [
  { camara: [1.55, 0.72, -2.55], mira: [0.06, 0.32, -0.36] },
  { camara: [1.48, 0.56, -0.82], mira: [0.22, 0.06, -0.76] },
  { camara: [0.85, 0.32, 0.04], mira: [0.34, -0.02, -0.76] },
  { camara: [0.26, 0.14, 0.22], mira: [0.41, -0.03, -0.76] },
];

/* ---------- Recorrido de La Rata (Constructor con laptop en la cafetería) ---------- */

/**
 * Segment 1 (`camaraAvance` from 0 to 1):
 * - 0.0: Three-quarter café establishing shot framing the worker, table, and laptop.
 * - 1.0: Closer framing on the worker and laptop while the forum context card appears.
 */
const PARADAS_HOMBRO_RATA: ParadaCamara[] = [
  { camara: [2.45, 0.96, -3.95], mira: [-0.04, -0.22, -0.68] },
  { camara: [2.1, 0.82, -3.45], mira: [-0.02, -0.17, -0.82] },
  { camara: [1.75, 0.68, -2.95], mira: [0.0, -0.12, -0.96] },
];

/**
 * Segment 2 (`camaraAvance` from 1 to 2):
 * - Keeps the laptop screen centered throughout the arc so it never drifts over empty furniture.
 * - 2.0: Close perpendicular framing of the laptop screen in the left half, clearing Back and PanelDerecho.
 */
const PARADAS_ZOOM_RATA: ParadaCamara[] = [
  { camara: [1.75, 0.68, -2.95], mira: [0.0, -0.12, -0.96] },
  { camara: [1.45, 0.42, -1.48], mira: [0.05, -0.28, -1.48] },
  { camara: [0.82, 0.14, -0.82], mira: [0.14, -0.31, -1.56] },
  { camara: [0.2, -0.07, -0.49], mira: [0.2, -0.32, -1.6] },
];

const curva = (puntos: Punto[]) =>
  new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));

type CurvasEscena = {
  caminoHombro: THREE.CatmullRomCurve3;
  miradaHombro: THREE.CatmullRomCurve3;
  caminoZoom: THREE.CatmullRomCurve3;
  miradaZoom: THREE.CatmullRomCurve3;
  posicionInicial: Punto;
};

function crearCurvas(tramo1: ParadaCamara[], tramo2: ParadaCamara[]): CurvasEscena {
  return {
    caminoHombro: curva(tramo1.map(({ camara }) => camara)),
    miradaHombro: curva(tramo1.map(({ mira }) => mira)),
    caminoZoom: curva(tramo2.map(({ camara }) => camara)),
    miradaZoom: curva(tramo2.map(({ mira }) => mira)),
    posicionInicial: tramo1[0].camara,
  };
}

const CURVAS_AVISPA = crearCurvas(PARADAS_HOMBRO_AVISPA, PARADAS_ZOOM_AVISPA);
const CURVAS_SERPIENTE = crearCurvas(PARADAS_HOMBRO_SERPIENTE, PARADAS_ZOOM_SERPIENTE);
const CURVAS_RATA = crearCurvas(PARADAS_HOMBRO_RATA, PARADAS_ZOOM_RATA);

function obtenerCurvas(animal: AnimalId): CurvasEscena {
  if (animal === "serpiente") return CURVAS_SERPIENTE;
  if (animal === "rata") return CURVAS_RATA;
  return CURVAS_AVISPA;
}

/** Posición inicial de la cámara para el `<Canvas>` de cada escenario. */
export function posicionCamaraInicial(animal: AnimalId): Punto {
  return obtenerCurvas(animal).posicionInicial;
}

const objetivo = new THREE.Vector3();

/** Posiciona la cámara según `camaraAvance` (0 = inicio, 1 = pausa intermedia, 2 = zoom al celular). */
export function moverCamaraTrampa(
  camara: THREE.Camera,
  camaraAvance: number,
  animal: AnimalId = "avispa",
) {
  const { caminoHombro, miradaHombro, caminoZoom, miradaZoom } = obtenerCurvas(animal);
  const c = THREE.MathUtils.clamp(camaraAvance, 0, 2);
  if (c <= 1) {
    const t = c * c * (3 - 2 * c);
    caminoHombro.getPoint(t, camara.position);
    miradaHombro.getPoint(t, objetivo);
  } else {
    const u = c - 1;
    const t = u * u * (3 - 2 * u);
    caminoZoom.getPoint(t, camara.position);
    miradaZoom.getPoint(t, objetivo);
  }
  camara.lookAt(objetivo);
}
