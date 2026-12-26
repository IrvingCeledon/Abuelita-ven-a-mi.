import type { RefObject } from "react";
import * as THREE from "three";

/** Rango del ambiente emocional de la escena: -3 (muy agresivo) a +3 (muy tranquilo). */
export const CLIMA_MIN = -3;
export const CLIMA_MAX = 3;

/** Máximo de puntos de peligro permitidos antes de caer en la estafa. */
export const MAX_PELIGRO = 3;

const COLOR_AGRESIVO_MAX = new THREE.Color("#140B07");
const COLOR_AGRESIVO_MEDIO = new THREE.Color("#4B2E14");
const COLOR_CALMA_MEDIA = new THREE.Color("#ECD6A2");
const COLOR_CALMA_MAX = new THREE.Color("#F6EFE0");

/** Estado mutable que lee la escena 3D en cada cuadro sin provocar re-renders de React. */
export type EstadoEscenaTrampa = {
  climaMeta: number;
  climaActual: number;
  transicion: number;
  pulsoError: number;
  reaccion: "neutro" | "acierto" | "error";
  colorBase: THREE.Color;
  sinMovimiento: boolean;
};

export type ConEscenaTrampa = {
  escena: RefObject<EstadoEscenaTrampa>;
};

/** Crea el estado inicial de la escena 3D al abrir una trampa. */
export function escenaInicial(colorHex: string, sinMovimiento: boolean): EstadoEscenaTrampa {
  return {
    climaMeta: 0,
    climaActual: 0,
    transicion: sinMovimiento ? 0 : 1,
    pulsoError: 0,
    reaccion: "neutro",
    colorBase: new THREE.Color(colorHex),
    sinMovimiento,
  };
}

/**
 * Calcula el clima objetivo (-3 a +3) según el estado de la partida, el peligro acumulado
 * y las secciones superadas. Si hay peligro activo domina lo oscuro; sin peligro aclara.
 */
export function calcularClima(
  estadoJuego: "jugando" | "ganado" | "estafado",
  peligro: number,
  superadas: number,
  jaques: number,
): number {
  if (estadoJuego === "estafado") return CLIMA_MIN;
  if (estadoJuego === "ganado") return CLIMA_MAX;
  if (peligro > 0) return -THREE.MathUtils.clamp(peligro, 0, MAX_PELIGRO);
  return THREE.MathUtils.clamp(superadas * 0.8 + jaques * 0.35, 0, CLIMA_MAX - 0.5);
}

/**
 * Calcula el color de fondo para un valor de `clima` entre -3 y +3.
 * En 0 devuelve el color original del animal para continuar la pantalla anterior sin cortes.
 */
export function calcularColorFondo(
  destino: THREE.Color,
  colorBase: THREE.Color,
  clima: number,
): THREE.Color {
  const c = THREE.MathUtils.clamp(clima, CLIMA_MIN, CLIMA_MAX);
  if (c < 0) {
    const t = -c / 3;
    if (t < 0.45) {
      return destino.copy(colorBase).lerp(COLOR_AGRESIVO_MEDIO, t / 0.45);
    }
    return destino.copy(COLOR_AGRESIVO_MEDIO).lerp(COLOR_AGRESIVO_MAX, (t - 0.45) / 0.55);
  }
  const t = c / 3;
  if (t < 0.55) {
    return destino.copy(colorBase).lerp(COLOR_CALMA_MEDIA, t / 0.55);
  }
  return destino.copy(COLOR_CALMA_MEDIA).lerp(COLOR_CALMA_MAX, (t - 0.55) / 0.45);
}

/** Intensidad de estática ambiental (0 a 0.65). Solo aparece cuando `clima < 0`. */
export function calcularEstatica(clima: number): number {
  if (clima >= 0) return 0;
  return THREE.MathUtils.clamp((-clima / 3) * 0.65, 0, 0.65);
}

/** Etiqueta de clima para el CSS de la interfaz (contraste de texto y botón Back). */
export function categoriaClima(clima: number): "agresivo" | "neutro" | "tranquilo" {
  if (clima <= -0.5) return "agresivo";
  if (clima >= 0.75) return "tranquilo";
  return "neutro";
}
