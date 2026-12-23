import type { RefObject } from "react";
import type Core from "smooothy";
import { ANIMALES } from "@/datos/animales";

/** Lo que la escena 3D lee en cada cuadro. Vive en un ref: no provoca renders. */
export type EstadoCarrusel = {
  slider: Core | null;
  /** Índice abierto, o null si se ve el carrusel. */
  abierto: number | null;
  /** Posición horizontal del cursor, de -1 a 1. */
  cursor: number;
  sinMovimiento: boolean;
};

export type ConEstado = { estado: RefObject<EstadoCarrusel> };

export const estadoInicial = (): EstadoCarrusel => ({
  slider: null,
  abierto: null,
  cursor: 0,
  sinMovimiento: false,
});

/** El carrusel da vueltas sin fin: convierte su posición en el índice de un animal. */
export function indiceEn(posicion: number) {
  const n = ANIMALES.length;
  return ((Math.round(-posicion) % n) + n) % n;
}
