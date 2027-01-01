import type { RefObject } from "react";
import * as THREE from "three";

/**
 * Los 5 estados posibles durante una trampa, de más seguro a estafado:
 * 0. Seguro  (Safe)    — estado inicial tranquilo al ver a la abuelita antes de la alerta
 * 1. Cautela (Caution) — estado al que cambia en cuanto llega la primera alerta (amenazante)
 * 2. Duda    (Doubt)
 * 3. Peligro (Danger)
 * 4. Estafado (Scammed)
 */
export type EstadoAlerta = "seguro" | "cautela" | "duda" | "peligro" | "estafado";

/** Etapas de la introducción interactiva con pausas antes de empezar a responder. */
export type FaseIntro =
  "estatica" | "calma" | "alerta" | "viajeHombro" | "hombro" | "viajeZoom" | "jugando";

export type InfoEstadoAlerta = {
  id: EstadoAlerta;
  nivel: number;
  /** Etiqueta visible en el sitio (en inglés). */
  etiqueta: string;
  /** Color de fondo de la escena para este estado. */
  colorFondo: string;
  /** Intensidad de estática ambiental (0 a 0.68). */
  estatica: number;
  /** Contraste de los textos del panel sobre este fondo. */
  tono: "claro" | "oscuro";
};

export const ESTADOS_ALERTA: readonly InfoEstadoAlerta[] = [
  {
    id: "seguro",
    nivel: 0,
    etiqueta: "Safe",
    colorFondo: "#EAEFD8",
    estatica: 0,
    tono: "claro",
  },
  {
    id: "cautela",
    nivel: 1,
    etiqueta: "Caution",
    colorFondo: "#4F2C14",
    estatica: 0.1,
    tono: "oscuro",
  },
  {
    id: "duda",
    nivel: 2,
    etiqueta: "Doubt",
    colorFondo: "#3A1912",
    estatica: 0.26,
    tono: "oscuro",
  },
  {
    id: "peligro",
    nivel: 3,
    etiqueta: "Danger",
    colorFondo: "#290A0E",
    estatica: 0.46,
    tono: "oscuro",
  },
  {
    id: "estafado",
    nivel: 4,
    etiqueta: "Paused to review",
    colorFondo: "#120406",
    estatica: 0.68,
    tono: "oscuro",
  },
] as const;

export const NIVEL_SEGURO = 0;
/** Estado activo en cuanto llega la primera alerta del estafador (Cautela). */
export const NIVEL_INICIAL = 1;
export const NIVEL_ESTAFADO = 4;

const COLORES_NIVEL = ESTADOS_ALERTA.map((e) => new THREE.Color(e.colorFondo));
const COLOR_CAUTELA_OSCURECIDO = new THREE.Color("#241008");
const colorCautelaTemporal = new THREE.Color();

export type ReaccionAbuelita = "normal" | "sorpresa" | "alivio" | "error" | "jaque" | "estafado";

/** Estado mutable que lee la escena 3D en cada cuadro sin provocar re-renders de React. */
export type EstadoEscenaTrampa = {
  /** Fase actual de la secuencia inicial y juego. */
  fase: FaseIntro;
  /** Nivel de alerta objetivo (0 a 4). */
  nivelMeta: number;
  /** Nivel de alerta suavizado en cada cuadro (0 a 4). */
  nivelActual: number;
  /** Avance de la estática inicial (0 = inicio sobre animal, 0.68 = cambio a abuelita, 1 = limpia). */
  estaticaAvance: number;
  /** Avance de la cámara: 0 = frente a la abuelita, 1 = detrás del hombro, 2 = zoom al celular. */
  camaraAvance: number;
  /** Pulso visual de la primera alerta sobre el teléfono (1 -> 0). */
  alertaPulso: number;
  /** Brief error distortion pulse (kept for compatibility with scene models). */
  pulsoError: number;
  /** Rewind static sweep progress (0 = idle, 0..1 = smooth static wave over 1.05s). */
  rebobinadoAvance: number;
  /** Gesto facial y postura actual de la abuelita. */
  reaccion: ReaccionAbuelita;
  colorBase: THREE.Color;
  sinMovimiento: boolean;
};

export type ConEscenaTrampa = {
  escena: RefObject<EstadoEscenaTrampa>;
};

/** Devuelve los datos del estado de alerta correspondiente a un índice (0 a 4). */
export function infoEstado(nivel: number): InfoEstadoAlerta {
  const indice = Math.round(THREE.MathUtils.clamp(nivel, NIVEL_SEGURO, NIVEL_ESTAFADO));
  return ESTADOS_ALERTA[indice];
}

/**
 * Crea el estado inicial de la escena 3D al presionar "Show me the message".
 * Con movimiento normal arranca en `Safe` (0) y cara normal/feliz hasta recibir la alerta.
 */
export function escenaInicial(colorHex: string, sinMovimiento: boolean): EstadoEscenaTrampa {
  return {
    fase: sinMovimiento ? "jugando" : "estatica",
    nivelMeta: sinMovimiento ? NIVEL_INICIAL : NIVEL_SEGURO,
    nivelActual: sinMovimiento ? NIVEL_INICIAL : NIVEL_SEGURO,
    estaticaAvance: sinMovimiento ? 1 : 0,
    camaraAvance: sinMovimiento ? 2 : 0,
    alertaPulso: 0,
    pulsoError: 0,
    rebobinadoAvance: 0,
    reaccion: sinMovimiento ? "sorpresa" : "normal",
    colorBase: new THREE.Color(colorHex),
    sinMovimiento,
  };
}

/**
 * Interpola el color de fondo entre los 5 estados (0 = Seguro ... 4 = Estafado).
 * En Cautela (1) mezcla ligeramente el color del animal hacia un tono amenazante oscuro.
 */
export function calcularColorFondo(
  destino: THREE.Color,
  colorBase: THREE.Color,
  nivel: number,
): THREE.Color {
  const n = THREE.MathUtils.clamp(nivel, NIVEL_SEGURO, NIVEL_ESTAFADO);
  const bajo = Math.floor(n);
  const alto = Math.min(NIVEL_ESTAFADO, bajo + 1);
  const t = n - bajo;

  const colorEn = (idx: number, salida: THREE.Color) => {
    if (idx === NIVEL_INICIAL) {
      return salida.copy(colorBase).lerp(COLOR_CAUTELA_OSCURECIDO, 0.72);
    }
    return salida.copy(COLORES_NIVEL[idx]);
  };

  colorEn(bajo, destino);
  if (alto === bajo) return destino;
  colorEn(alto, colorCautelaTemporal);
  return destino.lerp(colorCautelaTemporal, t);
}

/** Calcula la intensidad de estática ambiental (0 a 0.68) según el nivel suavizado (0 a 4). */
export function calcularEstatica(nivel: number): number {
  const n = THREE.MathUtils.clamp(nivel, NIVEL_SEGURO, NIVEL_ESTAFADO);
  const bajo = Math.floor(n);
  const alto = Math.min(NIVEL_ESTAFADO, bajo + 1);
  const t = n - bajo;
  return THREE.MathUtils.lerp(ESTADOS_ALERTA[bajo].estatica, ESTADOS_ALERTA[alto].estatica, t);
}
